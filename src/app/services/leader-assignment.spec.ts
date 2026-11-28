import {
  getLeaderInDirection,
  getLeadersFreeForPlayer,
  LeaderAssignment,
  reassignLeadersTakenByLockIn,
} from './leader-assignment';

interface TestLeader {
  id: string;
}

const paul = { id: 'paul-atreides' };
const jessica = { id: 'lady-jessica' };
const feyd = { id: 'feyd-rautha' };
const irulan = { id: 'princess-irulan' };

const chooseFirstLeader = <TLeader>(candidates: TLeader[]) => candidates[0];

function createAssignment(playerId: number, leader: TestLeader, isLockedIn = false): LeaderAssignment<TestLeader> {
  return { playerId, leader, isLockedIn };
}

describe('getLeaderInDirection', () => {
  it('wraps around to the first leader after the last one', () => {
    expect(getLeaderInDirection([paul, jessica, feyd], feyd.id, 'next')).toBe(paul);
  });

  it('wraps around to the last leader before the first one', () => {
    expect(getLeaderInDirection([paul, jessica, feyd], paul.id, 'previous')).toBe(feyd);
  });
});

describe('getLeadersFreeForPlayer', () => {
  it('excludes the own leader and leaders assigned to other players', () => {
    const assignments = [createAssignment(1, paul), createAssignment(2, jessica)];

    expect(getLeadersFreeForPlayer([paul, jessica, feyd], assignments, 1)).toEqual([feyd]);
  });

  it('falls back to leaders of other players when every leader is assigned', () => {
    const assignments = [createAssignment(1, paul), createAssignment(2, jessica)];

    expect(getLeadersFreeForPlayer([paul, jessica], assignments, 1)).toEqual([jessica]);
  });
});

describe('reassignLeadersTakenByLockIn', () => {
  it('gives a later player who was assigned the locked in leader a new leader', () => {
    const assignments = [createAssignment(1, feyd, true), createAssignment(2, feyd), createAssignment(3, jessica)];
    const remainingLeaderDeck = [paul, jessica, irulan];

    const updatedAssignments = reassignLeadersTakenByLockIn(assignments, remainingLeaderDeck, 1, chooseFirstLeader);

    expect(updatedAssignments.map((assignment) => assignment.leader)).toEqual([feyd, paul, jessica]);
  });

  it('gives two players who lost the same leader different new leaders', () => {
    const assignments = [createAssignment(1, feyd, true), createAssignment(2, feyd), createAssignment(3, feyd)];
    const remainingLeaderDeck = [paul, jessica];

    const updatedAssignments = reassignLeadersTakenByLockIn(assignments, remainingLeaderDeck, 1, chooseFirstLeader);

    expect(updatedAssignments.map((assignment) => assignment.leader)).toEqual([feyd, paul, jessica]);
  });

  it('keeps the leaders of players who are not affected', () => {
    const assignments = [createAssignment(1, feyd, true), createAssignment(2, jessica)];

    const updatedAssignments = reassignLeadersTakenByLockIn(assignments, [paul, jessica], 1, chooseFirstLeader);

    expect(updatedAssignments).toEqual(assignments);
  });
});
