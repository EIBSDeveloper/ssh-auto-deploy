pipeline {
    agent any

    environment {
        APP_DIR     = 'frontend'
        SSH_CRED_ID = 'jenkins'
        CPANEL_USER = 'elysiumproduct'
        SSH_HOST    = 'elysiumproduct.com'
        SSH_PORT    = '22'
        REMOTE_PATH = '/home/elysiumproduct/public_html/ssh-auto-deploy/' // Replace with your exact Document Root from cPanel > Domains
    }

    stages {
        stage('Checkout') {
            steps {
                git branch: 'main', url: 'https://github.com/EIBSDeveloper/ssh-auto-deploy.git'
            }
        }

        stage('Install Dependencies') {
            steps {
                dir("${APP_DIR}") {
                    bat 'npm ci'
                }
            }
        }

        stage('Build React App') {
            steps {
                dir("${APP_DIR}") {
                    bat 'npm run build'
                }
            }
        }

        stage('Verify Build') {
            steps {
                script {
                    if (!fileExists("${APP_DIR}/dist")) {
                        error("Build failed! 'dist' folder not found.")
                    }
                    echo 'Build successful!'
                }
            }
        }

        stage('Deploy to cPanel via SSH') {
            steps {
                sshagent(credentials: ["${SSH_CRED_ID}"]) {
                    bat '''
                        ssh -p %SSH_PORT% -o StrictHostKeyChecking=no %CPANEL_USER%@%SSH_HOST% "mkdir -p %REMOTE_PATH% && rm -rf %REMOTE_PATH%*"
                        scp -P %SSH_PORT% -o StrictHostKeyChecking=no -r %APP_DIR%/dist/. %CPANEL_USER%@%SSH_HOST%:%REMOTE_PATH%
                    '''
                }
            }
        }
    }

    post {
        success {
            echo 'React build deployed to cPanel via SSH successfully!'
        }
        failure {
            echo 'React pipeline failed. Check the build logs.'
        }
    }
}
