<?php

namespace App\Http\Controllers\API\Training;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\CourseModule;
use App\Models\Topic;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\DB;

class CurriculumController extends Controller
{
    // Get curriculum for a specific course
    public function getCurriculum($courseId)
    {
        $course = Course::with(['modules' => function($q) {
            $q->orderBy('order');
        }, 'modules.topics' => function($q) {
            $q->orderBy('order');
        }])->find($courseId);

        if (!$course) {
            return response()->json([
                'status' => false,
                'message' => 'Course not found'
            ], 404);
        }

        return response()->json([
            'status' => true,
            'message' => 'Curriculum retrieved successfully',
            'data' => $course->modules
        ], 200);
    }

    public function saveCurriculum(Request $request, $courseId)
    {
        $course = Course::find($courseId);
        $user = $request->user();

        if (!$course) {
            return response()->json([
                'status' => false,
                'message' => 'Course not found'
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'modules' => 'required|array',
            'modules.*.module_title' => 'required|string',
            'modules.*.duration' => 'required|string',
            'modules.*.description' => 'nullable|string',
            'modules.*.topics' => 'required|array',
            'modules.*.topics.*.topic_title' => 'required|string',
            'modules.*.id' => 'nullable|integer|exists:course_modules,id',
            'modules.*.topics.*.id' => 'nullable|integer|exists:topics,id'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            DB::beginTransaction();

            $modulesData = $request->modules;
            $existingModuleIds = [];
            $existingTopicIds = [];

            foreach ($modulesData as $moduleIndex => $module) {
                $filePath = null;

                // Handle file upload
                if ($request->hasFile("modules.{$moduleIndex}.file")) {
                    $file = $request->file("modules.{$moduleIndex}.file");
                    $filePath = $this->uploadFile($file, $courseId);
                }

                // Update existing module or create new one
                if (!empty($module['id'])) {
                    $courseModule = CourseModule::find($module['id']);

                    if ($courseModule && $courseModule->course_id == $courseId) {
                        $updateData = [
                            'module_title' => $module['module_title'],
                            'duration' => $module['duration'],
                            'description' => $module['description'] ?? '',
                            'order' => $moduleIndex,
                        ];

                        // Only update file path if new file was uploaded
                        if ($filePath) {
                            // Delete old file if exists
                            if ($courseModule->file_path) {
                                $this->deleteFile($courseModule->file_path);
                            }
                            $updateData['file_path'] = $filePath;
                        }

                        $courseModule->update($updateData);
                    }
                } else {
                    // Create new module
                    $courseModule = CourseModule::create([
                        'course_id' => $courseId,
                        'module_title' => $module['module_title'],
                        'duration' => $module['duration'],
                        'description' => $module['description'] ?? '',
                        'file_path' => $filePath,
                        'order' => $moduleIndex,
                        'created_by' => $user->staff_id ?? 1
                    ]);
                }

                $existingModuleIds[] = $courseModule->id;

                // Handle topics for this module
                if (!empty($module['topics'])) {
                    foreach ($module['topics'] as $topicIndex => $topic) {
                        if (!empty($topic['id'])) {
                            // Update existing topic
                            $topicModel = Topic::find($topic['id']);

                            if ($topicModel && $topicModel->module_id == $courseModule->id) {
                                $topicModel->update([
                                    'topic_title' => $topic['topic_title'],
                                    'order' => $topicIndex
                                ]);
                                $existingTopicIds[] = $topicModel->id;
                            }
                        } else {
                            // Create new topic
                            $topicModel = Topic::create([
                                'module_id' => $courseModule->id,
                                'topic_title' => $topic['topic_title'],
                                'order' => $topicIndex
                            ]);
                            $existingTopicIds[] = $topicModel->id;
                        }
                    }
                }
            }

            // Delete modules that were removed
            CourseModule::where('course_id', $courseId)
                ->whereNotIn('id', $existingModuleIds)
                ->delete();

            // Delete topics that were removed
            Topic::whereIn('module_id', $existingModuleIds)
                ->whereNotIn('id', $existingTopicIds)
                ->delete();

            DB::commit();

            $savedCurriculum = Course::with([
                'modules' => fn($q) => $q->orderBy('order'),
                'modules.topics' => fn($q) => $q->orderBy('order'),
            ])->find($courseId);

            return response()->json([
                'status' => true,
                'message' => 'Curriculum saved successfully',
                'data' => $savedCurriculum->modules
            ], 200);

        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'status' => false,
                'message' => 'Failed to save curriculum: ' . $e->getMessage()
            ], 500);
        }
    }

    private function uploadFile($file, $courseId)
    {
        $fileName = time() . '_' . $file->getClientOriginalName();
        $path = $file->storeAs("courses/{$courseId}/modules", $fileName, 'public');
        return Storage::url($path);
    }

    private function deleteFile($filePath)
    {
        // Convert URL to storage path
        $path = str_replace('/storage/', '', $filePath);
        if (Storage::disk('public')->exists($path)) {
            Storage::disk('public')->delete($path);
        }
    }
}
