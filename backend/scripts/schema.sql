-- FishVoice Studio Database Schema
-- MySQL 8.0+

-- Create database
CREATE DATABASE IF NOT EXISTS fishvoice_studio
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE fishvoice_studio;

-- Voices table
CREATE TABLE IF NOT EXISTS voices (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    language VARCHAR(10) DEFAULT 'en',
    reference_audio_path VARCHAR(500),
    avatar_color VARCHAR(7) DEFAULT '#6366f1',
    is_preset BOOLEAN DEFAULT FALSE,
    is_favorite BOOLEAN DEFAULT FALSE,
    settings JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_name (name),
    INDEX idx_language (language),
    INDEX idx_favorite (is_favorite)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Projects table
CREATE TABLE IF NOT EXISTS projects (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    youtube_url VARCHAR(500),
    default_voice_id INT,
    status ENUM('draft','in_progress','completed') DEFAULT 'draft',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (default_voice_id) REFERENCES voices(id) ON DELETE SET NULL,
    INDEX idx_status (status),
    INDEX idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Generations table
CREATE TABLE IF NOT EXISTS generations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT,
    voice_id INT,
    title VARCHAR(200),
    input_text TEXT NOT NULL,
    output_file_path VARCHAR(500),
    output_format ENUM('wav','mp3','flac') DEFAULT 'wav',
    duration_seconds FLOAT,
    file_size_bytes BIGINT,
    segment_order INT DEFAULT 0,
    speed FLOAT DEFAULT 1.0,
    temperature FLOAT DEFAULT 0.7,
    top_p FLOAT DEFAULT 0.8,
    repetition_penalty FLOAT DEFAULT 1.2,
    status ENUM('pending','processing','completed','failed') DEFAULT 'pending',
    error_message TEXT,
    processing_time_seconds FLOAT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL,
    FOREIGN KEY (voice_id) REFERENCES voices(id) ON DELETE SET NULL,
    INDEX idx_project (project_id),
    INDEX idx_voice (voice_id),
    INDEX idx_status (status),
    INDEX idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Settings table
CREATE TABLE IF NOT EXISTS settings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Generation queue table
CREATE TABLE IF NOT EXISTS generation_queue (
    id INT AUTO_INCREMENT PRIMARY KEY,
    generation_id INT NOT NULL,
    priority INT DEFAULT 5,
    status ENUM('queued','processing','completed','failed') DEFAULT 'queued',
    started_at TIMESTAMP NULL,
    completed_at TIMESTAMP NULL,
    FOREIGN KEY (generation_id) REFERENCES generations(id) ON DELETE CASCADE,
    INDEX idx_status (status),
    INDEX idx_priority (priority)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Default settings seed data
INSERT INTO settings (setting_key, setting_value) VALUES
    ('default_format', 'wav'),
    ('default_speed', '1.0'),
    ('default_temperature', '0.7'),
    ('default_top_p', '0.8'),
    ('default_repetition_penalty', '1.2'),
    ('output_directory', './storage/audio'),
    ('theme', 'dark'),
    ('auto_start_engine', 'false'),
    ('max_storage_gb', '50'),
    ('fish_speech_host', 'localhost'),
    ('fish_speech_port', '8080'),
    ('auto_cleanup_days', '30')
ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value);

-- Preset voices
INSERT INTO voices (name, description, language, avatar_color, is_preset) VALUES
    ('Alex', 'Professional male voice, clear and articulate. Perfect for tutorials and explainer videos.', 'en', '#6366f1', TRUE),
    ('Sarah', 'Warm female voice with a friendly tone. Great for storytelling and podcasts.', 'en', '#ec4899', TRUE),
    ('Marcus', 'Deep, authoritative voice. Ideal for documentaries and dramatic narration.', 'en', '#22c55e', TRUE),
    ('Emma', 'Young, energetic female voice. Perfect for gaming content and upbeat videos.', 'en', '#f59e0b', TRUE),
    ('David', 'Calm, soothing male voice. Excellent for meditation and relaxation content.', 'en', '#8b5cf6', TRUE)
ON DUPLICATE KEY UPDATE description = VALUES(description);
