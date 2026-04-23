/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Lead {
  id: string;
  name: string;
  category: string;
  location: string;
  phone?: string;
  phoneVerified?: boolean;
  address?: string;
  hasWebsite: boolean;
  notes?: string;
  sourceUrl?: string;
  googleMapsUrl?: string;
}

export interface OutreachMessage {
  leadId: string;
  content: string;
  timestamp: string;
}
