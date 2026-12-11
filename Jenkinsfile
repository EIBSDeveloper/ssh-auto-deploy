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
                    //bat '''
                   //     ssh -p %SSH_PORT% -o StrictHostKeyChecking=no -o WarnWeakCrypto=no-pq-kex %CPANEL_USER%@%SSH_HOST% "mkdir -p %REMOTE_PATH% && cd %REMOTE_PATH% && if [ ! -d .git ]; then git clone https://github.com/EIBSDeveloper/ssh-auto-deploy.git .; else git pull origin main; fi"
                    //'''
                    bat '''
                        "C:\\Program Files\\Git\\bin\\sh.exe" -c "ssh -p $SSH_PORT -o StrictHostKeyChecking=no -o WarnWeakCrypto=no-pq-kex $CPANEL_USER@$SSH_HOST 'mkdir -p $REMOTE_PATH && cd $REMOTE_PATH && if [ ! -d .git ]; then git clone https://github.com/EIBSDeveloper/ssh-auto-deploy.git .; else git pull origin main; fi'"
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