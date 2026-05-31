export class InvitationNotFoundException extends Error {
  constructor(token: string) {
    super(`Invitation not found: ${token}`);
  }
}

export class InvitationExpiredException extends Error {
  constructor() {
    super('This invitation has expired');
  }
}

export class AlreadyMemberException extends Error {
  constructor(email: string) {
    super(`User ${email} is already a member of this workspace`);
  }
}

export class InvitationAlreadyPendingException extends Error {
  constructor(email: string) {
    super(`A pending invitation already exists for ${email}`);
  }
}

export class MemberLimitExceededException extends Error {
  constructor() {
    super('Member limit for this workspace has been reached');
  }
}

export class InvitationsNotAllowedException extends Error {
  constructor() {
    super('Your current plan does not allow inviting members');
  }
}
