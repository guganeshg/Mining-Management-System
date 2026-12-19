
from django.db import models


class Equipment(models.Model):
    equipment_id = models.CharField(max_length=20, unique=True)
    equipment_name = models.CharField(max_length=150)
    equipment_type = models.CharField(max_length=100)
    model = models.CharField(max_length=100)
    quantity = models.PositiveIntegerField(default=1)

    status = models.CharField(
        max_length=30,
        choices=[
            ('Operational', 'Operational'),
            ('Under Maintenance', 'Under Maintenance'),
            ('Out of Service', 'Out of Service'),
        ],
        default='Operational'
    )

    last_maintenance_date = models.DateField()
    next_maintenance_date = models.DateField()

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.equipment_name
