/**
 * One place that decides whether someone may use admin privileges.
 *
 * Being an admin is not enough: while REQUIRE_ADMIN_MFA is on, an admin account only
 * gets admin powers after turning on two-step sign-in. Every controller that lets an
 * admin act on someone else's content must ask this helper, never `role === 'admin'`.
 */

const { getConfig } = require('../config/env');

/** True when the user is an admin and meets the two-step sign-in requirement. */
const hasAdminPrivileges = (user) =>
  Boolean(user) && user.role === 'admin' && (!getConfig().requireAdminMfa || user.mfaEnabled === true);

/** Admin role present, but two-step sign-in still missing. Used to explain a refusal. */
const adminNeedsMfa = (user) => Boolean(user) && user.role === 'admin' && !hasAdminPrivileges(user);

const isOwner = (ownerId, user) => Boolean(user) && Boolean(ownerId) && String(ownerId?._id || ownerId) === user.id;

/** Owner of the resource, or an admin with full privileges. */
const canManageResource = (ownerId, user) => isOwner(ownerId, user) || hasAdminPrivileges(user);

module.exports = { hasAdminPrivileges, adminNeedsMfa, isOwner, canManageResource };
