// Read from the n8n instance on 2026-11-05, published version of each workflow, read-only.
// Node names, types, positions and connections are exact. Emails, URLs, IDs, credentials and
// webhook paths are deliberately left out. Sticky notes are not counted as nodes.
window.WF = {
  lead: {
    name: 'Lead Capture', nodes: [
      ['form', 'New Lead Form', 0, 300, 'webhook', 'trigger'],
      ['settings', 'Settings', 220, 300, 'set'],
      ['clean', 'Clean Up Lead Data', 440, 300, 'set'],
      ['valid', 'Is Lead Valid?', 660, 300, 'if'],
      ['save', 'Save Lead to Sheet', 880, 200, 'sheets'],
      ['bad', 'Reply: Invalid Form', 880, 450, 'reply'],
      ['welcome', 'Send Welcome Email to Lead', 1100, 100, 'gmail'],
      ['notify', 'Notify Me of New Lead', 1100, 300, 'gmail'],
      ['ok', 'Reply: Success', 1100, 500, 'reply'],
    ],
    edges: [['form', 'settings'], ['settings', 'clean'], ['clean', 'valid'], ['valid', 'save'], ['valid', 'bad'], ['save', 'welcome'], ['save', 'notify'], ['save', 'ok']],
  },
  book: {
    name: 'Discovery Call Booking', nodes: [
      ['ask', 'Booking Page Asks for Open Times', 0, 0, 'webhook', 'trigger'],
      ['getcal', 'Get My Calendar (Next 15 Days)', 240, 0, 'gcal'],
      ['slots', 'Work Out Free Slots', 480, 0, 'code'],
      ['sendslots', 'Send Free Slots to Page', 720, 0, 'reply'],
      ['books', 'Lead Books a Call', 0, 400, 'webhook', 'trigger'],
      ['cleanb', 'Clean Up Booking', 240, 400, 'set'],
      ['checkcal', 'Check My Calendar at That Time', 480, 400, 'gcal'],
      ['checkt', 'Check Requested Time', 720, 400, 'code'],
      ['free', 'Is the Time Free?', 960, 400, 'if'],
      ['add', 'Add Call to My Calendar', 1200, 300, 'gcal'],
      ['another', 'Reply: Pick Another Time', 1200, 550, 'reply'],
      ['details', 'Booking Details', 1440, 300, 'set'],
      ['mark', 'Mark Lead as Booked', 1680, 100, 'sheets'],
      ['confirm', 'Send Confirmation to Lead', 1680, 300, 'gmail'],
      ['notifyb', 'Notify Me of New Booking', 1680, 500, 'gmail'],
      ['booked', 'Reply: Booked', 1680, 700, 'reply'],
    ],
    edges: [['ask', 'getcal'], ['getcal', 'slots'], ['slots', 'sendslots'], ['books', 'cleanb'], ['cleanb', 'checkcal'], ['checkcal', 'checkt'], ['checkt', 'free'], ['free', 'add'], ['free', 'another'], ['add', 'details'], ['details', 'mark'], ['details', 'confirm'], ['details', 'notifyb'], ['details', 'booked']],
  },
  follow: {
    name: 'Follow-ups and Offer', nodes: [
      ['run', 'Run 4 Times a Day', 0, 300, 'clock', 'trigger'],
      ['read', 'Read All Leads', 240, 300, 'sheets'],
      ['pick', 'Pick Who Gets an Email', 480, 300, 'code'],
      ['send', 'Send the Email', 720, 300, 'gmail'],
      ['record', 'Record That It Was Sent', 960, 300, 'sheets'],
    ],
    edges: [['run', 'read'], ['read', 'pick'], ['pick', 'send'], ['send', 'record']],
  },
};
