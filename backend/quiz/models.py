import secrets
from django.db import models
from django.db.models import Q

class Participant(models.Model):
    name = models.CharField(max_length=60, unique=True)

class Challenge(models.Model):
    creator = models.ForeignKey(Participant, models.CASCADE)
    title = models.CharField(max_length=100)
    token = models.CharField(max_length=64, default=secrets.token_urlsafe)
    created_at = models.DateTimeField(auto_now_add=True)

class Question(models.Model):
    challenge = models.ForeignKey(Challenge, models.CASCADE, related_name='questions')
    order = models.PositiveSmallIntegerField()
    text = models.CharField(max_length=200)
    class Meta:
        ordering = ['order']
        constraints = [models.UniqueConstraint(fields=['challenge', 'order'], name='ordre_unique'),
                       models.CheckConstraint(condition=Q(order__gte=1, order__lte=10), name='ordre_1_10')]

class AnswerOption(models.Model):
    question = models.ForeignKey(Question, models.CASCADE, related_name='options')
    text = models.CharField(max_length=100)
    is_correct = models.BooleanField(default=False)
    class Meta:
        ordering = ['id']
        constraints = [models.UniqueConstraint(fields=['question'], condition=Q(is_correct=True), name='une_seule_bonne')]

class Submission(models.Model):
    challenge = models.ForeignKey(Challenge, models.CASCADE, related_name='submissions')
    participant = models.ForeignKey(Participant, models.CASCADE)
    score = models.PositiveSmallIntegerField()
    created_at = models.DateTimeField(auto_now_add=True)
    class Meta:
        ordering = ['-score', 'created_at']
        constraints = [models.UniqueConstraint(fields=['challenge', 'participant'], name='une_participation')]

class ParticipantAnswer(models.Model):
    submission = models.ForeignKey(Submission, models.CASCADE, related_name='answers')
    question = models.ForeignKey(Question, models.CASCADE)
    option = models.ForeignKey(AnswerOption, models.CASCADE)
    class Meta:
        constraints = [models.UniqueConstraint(fields=['submission', 'question'], name='une_reponse')]
