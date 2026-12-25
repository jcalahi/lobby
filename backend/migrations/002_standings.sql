-- 002_standings.sql: wins and losses for each player.

create view standings as
select
  players.id as player_id,
  players.session_id,
  players.name,
  count(games.id) as games_played,
  count(*) filter (
    where (winner = 'A') = (players.id in (team_a_player1_id, team_a_player2_id))
  ) as wins,
  count(*) filter (
    where (winner = 'A') <> (players.id in (team_a_player1_id, team_a_player2_id))
  ) as losses
from players
left join games
  on games.winner is not null
  and players.id in (
    team_a_player1_id, team_a_player2_id,
    team_b_player1_id, team_b_player2_id
  )
group by players.id;
