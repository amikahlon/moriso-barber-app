/**
 * A booking belongs either to a registered customer (`users`) or to a guest
 * booked by the admin (`guest_name`, no account). Use this wherever a booking
 * is shown with a name, so both kinds read the same.
 */
export function bookingCustomerName(booking: {
  users?: { full_name: string } | null;
  guest_name?: string | null;
}): string {
  return booking.users?.full_name ?? booking.guest_name ?? 'לקוח';
}
