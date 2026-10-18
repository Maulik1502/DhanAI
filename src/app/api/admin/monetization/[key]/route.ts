import { requireAdminPermission } from '@/lib/admin/permissions';
import { AdminModule, AdminAction } from '@prisma/client';
import { db } from '@/lib/db';
import { invalidateMonetizationCache } from '@/lib/monetization/config';
import { ok, fail } from '@/lib/api/responses';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ key: string }> }
) {
  const auth = await requireAdminPermission(AdminModule.MONETIZATION, AdminAction.EDIT);
  if ('error' in auth) return auth.error;

  try {
    const { key } = await params;
    const body = await request.json().catch(() => ({}));

    const updateData: any = {};
    if (typeof body.isEnabled === 'boolean') updateData.isEnabled = body.isEnabled;
    if (typeof body.minUserThreshold === 'number') updateData.minUserThreshold = Math.max(0, body.minUserThreshold);
    if (typeof body.rolloutPercentage === 'number') {
      updateData.rolloutPercentage = Math.min(100, Math.max(0, Math.round(body.rolloutPercentage)));
    }
    if (typeof body.partnerName === 'string') updateData.partnerName = body.partnerName.trim();
    if (typeof body.partnerUrl === 'string') updateData.partnerUrl = body.partnerUrl.trim();
    if (typeof body.payoutInfo === 'string') updateData.payoutInfo = body.payoutInfo.trim();
    if (typeof body.badgeText === 'string') updateData.badgeText = body.badgeText.trim();
    if (typeof body.bannerHeadline === 'string') updateData.bannerHeadline = body.bannerHeadline.trim();
    if (typeof body.bannerSubtext === 'string') updateData.bannerSubtext = body.bannerSubtext.trim();
    if (typeof body.description === 'string') updateData.description = body.description.trim();

    updateData.updatedBy = (auth as any).user?.email || 'admin';

    const updated = await db.monetizationModuleConfig.update({
      where: { key },
      data: updateData,
    });

    await invalidateMonetizationCache();

    return ok({ config: updated });
  } catch (error: any) {
    console.error('[AdminMonetizationPatchRoute] Error:', error);
    return fail(error.message || 'Failed to update module configuration', 500);
  }
}
