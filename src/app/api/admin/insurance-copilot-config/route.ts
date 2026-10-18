import { z } from 'zod';
import { fail, ok, validateJson } from '@/lib/api/responses';
import { AdminModule, AdminAction, requireAdminPermission } from '@/lib/admin/permissions';
import {
  getInsuranceCopilotConfig,
  saveInsuranceCopilotConfig,
} from '@/lib/insurance/copilot-config';

const configSchema = z.object({
  freeMonthlyLimit: z.number().int().min(0).max(100),
  proMonthlyLimit: z.number().int().min(0).max(1000),
  eliteMonthlyLimit: z.number().int().min(0).max(9999),
  systemPromptTemplate: z.string().min(20),
  focusAreas: z.array(z.string()).optional(),
});

export async function GET() {
  const admin = await requireAdminPermission(AdminModule.INSURANCE, AdminAction.VIEW);
  if ('error' in admin) return admin.error;

  const config = await getInsuranceCopilotConfig();
  return ok(config);
}

export async function POST(request: Request) {
  const admin = await requireAdminPermission(AdminModule.INSURANCE, AdminAction.EDIT);
  if ('error' in admin) return admin.error;

  try {
    const payload = await validateJson(request, configSchema);
    const updated = await saveInsuranceCopilotConfig(payload);
    return ok(updated, 'Insurance Co-Pilot configuration saved successfully');
  } catch (err) {
    return fail(err, 400);
  }
}
