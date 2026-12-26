export interface FollowingRelationUser {
  mid: number
  uname: string
  face: string
  mtime: number
  tag: number[] | null
  special: number
}

export interface FollowingGroup {
  tagid: number
  name: string
  count: number
  tip: string
}

export interface FollowingGroupsResult {
  code: number
  message: string
  data?: FollowingGroup[]
}

export type MomentsPinnedGroup = Pick<FollowingGroup, 'tagid' | 'name'>
export const MAX_MOMENTS_PINNED_GROUPS = 2

const DEFAULT_FOLLOWING_GROUP_ID = 0
const SPECIAL_FOLLOWING_GROUP_ID = -10
const QUIET_FOLLOWING_GROUP_ID = -2

const SYSTEM_FOLLOWING_GROUP_IDS = new Set<number>([
  DEFAULT_FOLLOWING_GROUP_ID,
  SPECIAL_FOLLOWING_GROUP_ID,
  QUIET_FOLLOWING_GROUP_ID,
])

const FALLBACK_SYSTEM_GROUP_IDS = new Set<number>([
  DEFAULT_FOLLOWING_GROUP_ID,
  SPECIAL_FOLLOWING_GROUP_ID,
])

export function getValidFollowingGroupIds(groups: readonly FollowingGroup[]): Set<number> {
  return new Set(groups.map((group) => group.tagid))
}

export function isSystemFollowingGroupId(id: number): boolean {
  return SYSTEM_FOLLOWING_GROUP_IDS.has(id)
}

/** 保留固定顺序，只存 ID 和名称。空数组表示取消全部固定，null 表示数据无效。 */
export function normalizeMomentsPinnedGroups(value: unknown): MomentsPinnedGroup[] | null {
  if (!Array.isArray(value)) return null

  const groups: MomentsPinnedGroup[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object') continue
    const { tagid, name } = item as Partial<MomentsPinnedGroup>
    if (
      typeof tagid !== 'number' ||
      !Number.isSafeInteger(tagid) ||
      (tagid < 0 && !isSystemFollowingGroupId(tagid)) ||
      typeof name !== 'string' ||
      !name.trim() ||
      groups.some((group) => group.tagid === tagid)
    )
      continue
    groups.push({ tagid, name: name.trim() })
    if (groups.length === MAX_MOMENTS_PINNED_GROUPS) break
  }
  return value.length > 0 && groups.length === 0 ? null : groups
}

export function normalizeFollowingGroupIds(
  groupIds: readonly number[],
  validTagIds?: ReadonlySet<number>,
): number[] {
  const ids = new Set<number>()
  const shouldFilter = Boolean(validTagIds && validTagIds.size > 0)
  for (const id of groupIds) {
    if (!Number.isSafeInteger(id)) continue
    if (shouldFilter && !validTagIds!.has(id) && !isSystemFollowingGroupId(id)) continue
    ids.add(id)
  }
  // 特别关注等系统负值分组独立于普通分组；过滤陈旧 tagid 后若无有效普通分组，归入默认分组。
  if (![...ids].some((id) => id >= DEFAULT_FOLLOWING_GROUP_ID)) ids.add(DEFAULT_FOLLOWING_GROUP_ID)
  return [...ids]
}

export function getFollowingGroupIds(
  tags: number[] | null,
  special: number,
  validTagIds?: ReadonlySet<number>,
): number[] {
  const ids = new Set<number>(tags ?? [])
  if (special === 1) ids.add(SPECIAL_FOLLOWING_GROUP_ID)
  return normalizeFollowingGroupIds([...ids], validTagIds)
}

/** Put the default group last, preserving other groups' and uploaders' relative order. */
export function groupFollowingUploaders<T extends { groupIds: number[] }>(
  uploaders: T[],
  groups: FollowingGroup[],
  fallbackName: (id: number) => string,
) {
  const validTagIds = getValidFollowingGroupIds(groups)
  const hasAuthoritativeGroups = validTagIds.size > 0
  const grouped = new Map(groups.map((group) => [group.tagid, { ...group, uploaders: [] as T[] }]))
  for (const uploader of uploaders) {
    const effectiveGroupIds = normalizeFollowingGroupIds(
      uploader.groupIds,
      hasAuthoritativeGroups ? validTagIds : undefined,
    )
    for (const id of effectiveGroupIds) {
      let group = grouped.get(id)
      if (!group) {
        // B 站删除关注分组后 followings 的 user.tag 仍会残留已删除 tagid；
        // 当权威分组列表已加载时不再为未知自定义 tagid 合成「分组 <数字ID>」。
        if (hasAuthoritativeGroups && !FALLBACK_SYSTEM_GROUP_IDS.has(id)) continue
        group = { tagid: id, name: fallbackName(id), count: 0, tip: '', uploaders: [] }
        grouped.set(id, group)
      }
      group.uploaders.push(uploader)
    }
  }
  return [...grouped.values()].sort(
    (a, b) =>
      Number(a.tagid === DEFAULT_FOLLOWING_GROUP_ID) -
      Number(b.tagid === DEFAULT_FOLLOWING_GROUP_ID),
  )
}
