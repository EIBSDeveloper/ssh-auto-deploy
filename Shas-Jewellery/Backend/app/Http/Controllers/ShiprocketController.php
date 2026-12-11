<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

/**
 * ShiprocketController - Preserved for backwards compatibility with legacy API routes.
 * Seamlessly delegates to IndiaPostController.
 */
class ShiprocketController extends Controller
{
    protected IndiaPostController $indiaPostController;

    public function __construct(IndiaPostController $indiaPostController)
    {
        $this->indiaPostController = $indiaPostController;
    }

    public function getSettings()
    {
        return $this->indiaPostController->getSettings();
    }

    public function saveSettings(Request $request)
    {
        return $this->indiaPostController->saveSettings($request);
    }

    public function testConnection(Request $request)
    {
        return $this->indiaPostController->testConnection($request);
    }
}
