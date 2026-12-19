from django.db import models


class Operation(models.Model):
    operation_id = models.CharField(max_length=20, unique=True)
    mining_location = models.CharField(max_length=150)
    operation_type = models.CharField(max_length=100)
    mineral_type = models.CharField(max_length=100)

    start_date = models.DateField()
    end_date = models.DateField()

    status = models.CharField(
        max_length=30,
        choices=[
            ('Active', 'Active'),
            ('Planned', 'Planned'),
            ('On Hold', 'On Hold'),
            ('Completed', 'Completed'),
            ('Cancelled', 'Cancelled'),
        ],
        default='Planned'
    )

    assigned_workers = models.JSONField(default=list, blank=True)
    assigned_equipment = models.JSONField(default=list, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.operation_id