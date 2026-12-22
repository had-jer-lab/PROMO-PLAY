# PROMO PLAY
React (Vite, Tailwind) -> Django REST Framework -> PostgreSQL
Modèles : Participant, Challenge, Question, AnswerOption, Submission, ParticipantAnswer
API : GET noms/ ; GET,POST challenges/ ; GET challenges/{id}/ ; POST challenges/{id}/submit/ ; GET challenges/{id}/details/ (en-tête X-Token)

1. `CREATE DATABASE promo_play;` puis mot de passe et code dans `backend/config/settings.py`
2. Dans `backend` : `python -m venv venv`, activer, `pip install -r requirements.txt`, `python manage.py migrate`, `python manage.py runserver`
3. À la racine : `npm install`, `npm run dev`
