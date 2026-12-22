from django.conf import settings
from django.db import IntegrityError, transaction
from django.shortcuts import get_object_or_404
from rest_framework import serializers as s
from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import *
from .noms import FILLES

class QuestionIn(s.Serializer):
    text = s.CharField(max_length=200)
    options = s.ListField(child=s.CharField(max_length=100), min_length=4, max_length=4)
    correct = s.IntegerField(min_value=0, max_value=3)

class ChallengeIn(s.Serializer):
    creator = s.ChoiceField(FILLES)
    title = s.CharField(max_length=100, required=False, allow_blank=True)
    questions = QuestionIn(many=True)
    def validate_questions(self, q):
        if len(q) != 10:
            raise s.ValidationError('Il faut exactement 10 questions.')
        if any(len({o.lower() for o in x['options']}) < 4 for x in q):
            raise s.ValidationError('Les 4 choix doivent être différents.')
        return q

def erreur(message, status=400):
    return Response({'erreur': message}, status=status)

def code_ok(request):
    return request.data.get('code') == settings.CODE_PROMO

def resume(c):
    return {'id': c.id, 'title': c.title, 'creator': c.creator.name, 'total': c.submissions.count()}

@api_view(['GET'])
def noms(request):
    return Response(FILLES)

@api_view(['GET', 'POST'])
def challenges(request):
    if request.method == 'GET':
        return Response([resume(c) for c in Challenge.objects.select_related('creator').order_by('-created_at')])
    if not code_ok(request):
        return erreur('Code de la promo incorrect.', 403)
    f = ChallengeIn(data=request.data)
    if not f.is_valid():
        return erreur('Complète les 10 questions, avec 4 choix différents et une bonne réponse chacune.')
    d = f.validated_data
    with transaction.atomic():
        creator, _ = Participant.objects.get_or_create(name=d['creator'])
        c = Challenge.objects.create(creator=creator, title=d.get('title') or f'Me connais-tu vraiment ? ({creator.name})')
        for i, q in enumerate(d['questions'], 1):
            question = Question.objects.create(challenge=c, order=i, text=q['text'])
            for j, texte in enumerate(q['options']):
                AnswerOption.objects.create(question=question, text=texte, is_correct=j == q['correct'])
    return Response({'id': c.id, 'token': c.token}, status=201)

@api_view(['GET'])
def challenge(request, pk):
    c = get_object_or_404(Challenge, pk=pk)
    # is_correct n'est jamais envoyé ici
    return Response({**resume(c),
        'questions': [{'id': q.id, 'text': q.text, 'options': [{'id': o.id, 'text': o.text} for o in q.options.all()]}
                      for q in c.questions.prefetch_related('options')],
        'classement': [{'name': x.participant.name, 'score': x.score} for x in c.submissions.select_related('participant')]})

@api_view(['POST'])
def submit(request, pk):
    c = get_object_or_404(Challenge, pk=pk)
    if not code_ok(request):
        return erreur('Code de la promo incorrect.', 403)
    name, reponses = request.data.get('name'), request.data.get('answers')
    if name not in FILLES or name == c.creator.name:
        return erreur('Choisis ton nom (tu ne peux pas jouer à ton propre quiz).')
    questions = list(c.questions.prefetch_related('options'))
    try:
        choix = [(q, next(o for o in q.options.all() if o.id == reponses[str(q.id)])) for q in questions]
    except (KeyError, TypeError, StopIteration):
        return erreur('Réponds aux 10 questions.')
    score = sum(o.is_correct for _, o in choix)
    try:
        with transaction.atomic():
            p, _ = Participant.objects.get_or_create(name=name)
            sub = Submission.objects.create(challenge=c, participant=p, score=score)
            ParticipantAnswer.objects.bulk_create([ParticipantAnswer(submission=sub, question=q, option=o) for q, o in choix])
    except IntegrityError:
        return erreur('Tu as déjà participé à ce quiz 💕', 409)
    return Response({'name': name, 'score': score}, status=201)

@api_view(['GET'])
def details(request, pk):
    c = get_object_or_404(Challenge, pk=pk)
    if request.headers.get('X-Token') != c.token:
        return erreur('Réservé à la créatrice du quiz.', 403)
    bonnes = {o.question_id: o.text for o in AnswerOption.objects.filter(question__challenge=c, is_correct=True)}
    return Response([{'name': x.participant.name, 'score': x.score, 'answers': [
        {'question': a.question.text, 'choix': a.option.text, 'bonne': bonnes[a.question_id], 'ok': a.option.is_correct}
        for a in x.answers.select_related('question', 'option').order_by('question__order')]}
        for x in c.submissions.select_related('participant')])
