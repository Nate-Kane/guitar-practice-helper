/** Must match the uid checked in firestore.rules. */
export const ADMIN_UID = 'xRgbgleCNfPsebOBcKTz8wiSNzX2';

export const isAdminUid = (uid: string | undefined): boolean => uid === ADMIN_UID;
