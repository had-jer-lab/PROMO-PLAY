from django.urls import path
from quiz import views as v
urlpatterns = [
    path('api/noms/', v.noms),
    path('api/challenges/', v.challenges),
    path('api/challenges/<int:pk>/', v.challenge),
    path('api/challenges/<int:pk>/submit/', v.submit),
    path('api/challenges/<int:pk>/details/', v.details),
]
