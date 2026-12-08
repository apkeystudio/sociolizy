export function buildTicketLookupFilter(ticketId: string, ownerUuid?: string) {
  return {
    ticket_id: ticketId,
    ...(ownerUuid ? { user_uuid: ownerUuid } : {}),
  };
}
