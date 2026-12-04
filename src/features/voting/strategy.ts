export interface VotingStrategy<TBallot, TResult> {
  mode: string
  validateBallot(ballot: unknown, voterId: string, candidateIds: string[]): ballot is TBallot
  aggregate(ballots: readonly TBallot[]): TResult
  compareResults(left: TResult, right: TResult): number
}
