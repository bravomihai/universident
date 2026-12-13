import { AppointmentStatus } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";

export const recentConfirmedAppointments = {
  where: { confirmedAt: { not: null } },
  orderBy: [{ scheduledStartsAt: "desc" }, { id: "desc" }],
  take: 10,
} satisfies Prisma.AppointmentFindManyArgs;

export const recentPatientCancellationRecords = {
  ...recentConfirmedAppointments,
  select: { isLateCancellation: true },
} satisfies Prisma.AppointmentFindManyArgs;

export const recentStudentCancellationRecords = {
  ...recentConfirmedAppointments,
  select: { status: true },
} satisfies Prisma.AppointmentFindManyArgs;

export function countLatePatientCancellations(appointments: readonly { isLateCancellation: boolean }[]) {
  return appointments.filter((appointment) => appointment.isLateCancellation).length;
}

export function countStudentCancellations(appointments: readonly { status: AppointmentStatus }[]) {
  return appointments.filter((appointment) => appointment.status === AppointmentStatus.CANCELLED_BY_STUDENT).length;
}
