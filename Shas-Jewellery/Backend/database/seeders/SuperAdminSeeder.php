<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

use App\Models\User;
use Illuminate\Support\Facades\Hash;

class SuperAdminSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Using email 'admin@shas.com' as standard Laravel requires an email. 
        // The 'name' field is set to 'ShasAdmin'.
        User::updateOrCreate(
            ['email' => 'admin@shas.com'],
            [
                'name' => 'ShasAdmin',
                'password' => Hash::make('Shas@123'),
            ]
        );
    }
}
