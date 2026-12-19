from rest_framework import viewsets
from .models import SafetyRecord
from .serializers import SafetyRecordSerializer


class SafetyRecordViewSet(viewsets.ModelViewSet):
    queryset = SafetyRecord.objects.all().order_by('-incident_date')
    serializer_class = SafetyRecordSerializer