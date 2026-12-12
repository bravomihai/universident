BEGIN;

ALTER TABLE "appointment"
DROP CONSTRAINT "appointment_schedule_check",
ADD CONSTRAINT "appointment_schedule_check"
CHECK (
    "scheduledEndsAt" > "scheduledStartsAt"
    AND "patientAgeAtAppointment" BETWEEN 18 AND 130
    AND "version" >= 1
    AND CASE
        WHEN (
            "status" = 'REJECTED' AND "statusReasonCode" IN ('STUDENT_REJECTED', 'AVAILABILITY_CANCELLED')
        ) OR (
            "status" = 'CANCELLED_BY_STUDENT' AND "statusReasonCode" IN ('STUDENT_CANCELLED', 'STUDENT_AVAILABILITY_CANCELLED')
        ) OR (
            "status" = 'CANCELLED_BY_PATIENT' AND "statusReasonCode" = 'PATIENT_CANCELLED'
        ) THEN (
            "statusReason" IS NULL
            OR char_length(btrim("statusReason")) BETWEEN 1 AND 500
        )
        ELSE (
            ("statusReason" IS NULL OR char_length(btrim("statusReason")) BETWEEN 20 AND 500)
            AND (
                "status" NOT IN ('REJECTED', 'SUPERSEDED', 'EXPIRED', 'CANCELLED_BY_PATIENT', 'CANCELLED_BY_STUDENT')
                OR "statusReason" IS NOT NULL
            )
        )
    END
    AND (
        NOT "isLateCancellation"
        OR "status" = 'CANCELLED_BY_PATIENT'
    )
);

COMMIT;
