pipeline {
    agent any

    environment {
        // Dynamic name for the immutable frozen release package
        PACKAGE_NAME = "app-snapshot-${BUILD_NUMBER}.zip"
    }

    stages {
        // ==========================================
        // PHASE 1: AUTOMATED GIT CI (30 POINTS)
        // ==========================================
        stage('Phase 1 - Install Dependencies') {
            steps {
                echo 'Installing workspace dependencies with Node...'
                // Using npm since package-lock.json is in your sidebar
                sh 'npm ci'
            }
        }

        stage('Phase 1 - Code Linting / SCA') {
            steps {
                echo 'Running Static Code Analysis rules...'
                // Triggers your eslint.config.js checks
                sh 'npm run lint'
            }
        }

        stage('Phase 1 - Run Unit Tests') {
            steps {
                echo 'Executing project automation test suite...'
                sh 'npm run test'
            }
        }

        stage('Phase 1 - Dry-Run Verification Build') {
            steps {
                echo 'Verifying Vite application compilation logic...'
                sh 'npm run build'
                echo 'CI validation gates passed successfully!'
            }
        }
    }

    post {
        failure {
            echo 'Quality gates failed. Build marked broken.'
        }
    }
}
