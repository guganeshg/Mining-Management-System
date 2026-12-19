
from django.db import models


class SafetyRecord(models.Model):

    safety_id = models.CharField(max_length=20, unique=True)

    incident_type = models.CharField(max_length=100)

    mining_location = models.CharField(max_length=150)

    description = models.TextField()

    incident_date = models.DateField()

    reported_by = models.CharField(max_length=100)

    worker_id = models.CharField(max_length=30, blank=True, default='')

    status = models.CharField(
        max_length=30,
        choices=[
            ('Open', 'Open'),
            ('Under Investigation', 'Under Investigation'),
            ('Resolved', 'Resolved'),
            ('Compliant', 'Compliant'),
        ],
        default='Open'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.safety_id
