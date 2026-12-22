import os
from pathlib import Path
BASE_DIR = Path(__file__).resolve().parent.parent

# ===== À MODIFIER =====
MOT_DE_PASSE_DB = os.getenv('DB_PASSWORD', 'postgres')
CODE_PROMO = os.getenv('CODE_PROMO', 'CHANGE-MOI')
# ======================

SECRET_KEY = os.getenv('SECRET_KEY', 'dev-seulement-a-changer')
DEBUG = os.getenv('DEBUG', '1') == '1'
ALLOWED_HOSTS = os.getenv('ALLOWED_HOSTS', 'localhost,127.0.0.1,.vercel.app').split(',')
INSTALLED_APPS = ['django.contrib.' + a for a in ('admin', 'auth', 'contenttypes', 'sessions', 'messages', 'staticfiles')] + ['rest_framework', 'quiz']
MIDDLEWARE = ['django.middleware.security.SecurityMiddleware', 'whitenoise.middleware.WhiteNoiseMiddleware', 'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware', 'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware', 'django.contrib.messages.middleware.MessageMiddleware']
TEMPLATES = [{'BACKEND': 'django.template.backends.django.DjangoTemplates', 'APP_DIRS': True,
    'OPTIONS': {'context_processors': ['django.template.context_processors.request',
        'django.contrib.auth.context_processors.auth', 'django.contrib.messages.context_processors.messages']}}]
ROOT_URLCONF = 'config.urls'
DATABASES = {'default': {'ENGINE': 'django.db.backends.postgresql', 'NAME': 'promo_play',
    'USER': 'postgres', 'PASSWORD': MOT_DE_PASSE_DB, 'HOST': 'localhost', 'PORT': '5432'}}
STATIC_URL = 'static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'
TIME_ZONE = 'Africa/Algiers'
REST_FRAMEWORK = {'DEFAULT_AUTHENTICATION_CLASSES': [], 'UNAUTHENTICATED_USER': None}

ROOT_URLCONF = 'config.urls'
WSGI_APPLICATION = 'config.wsgi.application'
# En ligne : Render fournit DATABASE_URL
if os.getenv('DATABASE_URL'):
    import dj_database_url
    DATABASES = {'default': dj_database_url.parse(os.environ['DATABASE_URL'], conn_max_age=0, conn_health_checks=False)}
    DATABASES['default']['DISABLE_SERVER_SIDE_CURSORS'] = True  # compatible pooler Neon
CSRF_TRUSTED_ORIGINS = ['https://' + h.replace('.vercel.app', '*.vercel.app') if h.startswith('.') else 'https://' + h for h in ALLOWED_HOSTS if h not in ('localhost', '127.0.0.1')]
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
