export interface VotingStrategy<TBallot, TResult, TComparable = TResult> {
  mode: string
  validateBallot(
    ballot: unknown,
    voterId: string,
    candidateIds: readonly string[],
  ): ballot is TBallot
  aggregate(ballots: readonly TBallot[], participantIds: readonly string[]): TResult
  compareResults(left: TComparable, right: TComparable): number
}
