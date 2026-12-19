
from rest_framework import serializers
from .models import SafetyRecord


class SafetyRecordSerializer(serializers.ModelSerializer):

    worker_name = serializers.CharField(source='reported_by')
    record_type = serializers.CharField(source='incident_type')
    record_date = serializers.DateField(source='incident_date')

    class Meta:
        model = SafetyRecord
        fields = [
            'id',
            'safety_id',
            'worker_id',
            'worker_name',
            'mining_location',
            'record_type',
            'record_date',
            'status',
            'description',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at']
