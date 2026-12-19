from django.db import models


class Worker(models.Model):

    worker_id = models.CharField(max_length=20, unique=True)
    full_name = models.CharField(max_length=150)
    contact_number = models.CharField(max_length=20)
    address = models.TextField()
    job_role = models.CharField(max_length=100)

    attendance = models.CharField(
        max_length=20,
        choices=[
            ('Present', 'Present'),
            ('Absent', 'Absent'),
            ('On Leave', 'On Leave'),
        ],
        default='Present'
    )

    joining_date = models.DateField()

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.full_name