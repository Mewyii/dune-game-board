export interface AssignableLeader {
  id: string;
}

export interface LeaderAssignment<TLeader extends AssignableLeader> {
  playerId: number;
  leader: TLeader;
  isLockedIn: boolean;
}

export type LeaderBrowseDirection = 'next' | 'previous';

export type ChooseRandomLeader = <TLeader>(candidates: TLeader[]) => TLeader | undefined;

/** Browses through the leader deck in a circle. */
export function getLeaderInDirection<TLeader extends AssignableLeader>(
  leaderDeck: TLeader[],
  currentLeaderId: string,
  direction: LeaderBrowseDirection,
) {
  const currentIndex = leaderDeck.findIndex((leader) => leader.id === currentLeaderId);
  if (currentIndex < 0) {
    return undefined;
  }

  const step = direction === 'next' ? 1 : -1;
  const targetIndex = (currentIndex + step + leaderDeck.length) % leaderDeck.length;
  return leaderDeck[targetIndex];
}

/**
 * Leaders of the deck that aren't assigned to the player or another player yet.
 * Falls back to all other leaders of the deck if every leader is assigned.
 */
export function getLeadersFreeForPlayer<TLeader extends AssignableLeader>(
  leaderDeck: TLeader[],
  assignments: LeaderAssignment<TLeader>[],
  playerId: number,
) {
  const ownLeaderId = assignments.find((assignment) => assignment.playerId === playerId)?.leader.id;
  const otherLeaderIds = assignments
    .filter((assignment) => assignment.playerId !== playerId)
    .map((assignment) => assignment.leader.id);

  const leadersNotOwnedByThePlayer = leaderDeck.filter((leader) => leader.id !== ownLeaderId);
  const unassignedLeaders = leadersNotOwnedByThePlayer.filter((leader) => !otherLeaderIds.includes(leader.id));

  return unassignedLeaders.length > 0 ? unassignedLeaders : leadersNotOwnedByThePlayer;
}

/**
 * Players who haven't locked in yet and were assigned the leader another player just locked in get a new random leader.
 * Players who lock in first have priority.
 */
export function reassignLeadersTakenByLockIn<
  TLeader extends AssignableLeader,
  TAssignment extends LeaderAssignment<TLeader>,
>(
  assignments: TAssignment[],
  remainingLeaderDeck: TLeader[],
  lockedInPlayerId: number,
  chooseRandomLeader: ChooseRandomLeader,
) {
  const lockedInLeaderId = assignments.find((assignment) => assignment.playerId === lockedInPlayerId)?.leader.id;
  const updatedAssignments = [...assignments];

  for (let i = 0; i < updatedAssignments.length; i++) {
    const assignment = updatedAssignments[i];
    const hasLostLeader =
      assignment.playerId !== lockedInPlayerId && !assignment.isLockedIn && assignment.leader.id === lockedInLeaderId;
    if (!hasLostLeader) {
      continue;
    }

    const freeLeaders = getLeadersFreeForPlayer(remainingLeaderDeck, updatedAssignments, assignment.playerId);
    const newLeader = chooseRandomLeader(freeLeaders);
    if (newLeader) {
      updatedAssignments[i] = { ...assignment, leader: newLeader };
    }
  }

  return updatedAssignments;
}
