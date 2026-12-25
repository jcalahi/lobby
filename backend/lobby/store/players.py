from dataclasses import dataclass
from datetime import datetime

from psycopg import AsyncConnection
from psycopg.rows import class_row


@dataclass
class Player:
    id: int
    session_id: int
    name: str
    partner_id: int | None
    queued_at: datetime
    sitting_out: bool
    left_at: datetime | None


async def create_player(conn: AsyncConnection, session_id: int, name: str) -> Player:
    async with conn.cursor(row_factory=class_row(Player)) as cur:
        await cur.execute(
            """
              insert into players (session_id, name)
              values (%s, %s)
              returning id, session_id, name, partner_id, queued_at, sitting_out, left_at
            """,
            (session_id, name),
        )
        player = await cur.fetchone()
        assert player is not None
        return player


async def list_queue(conn: AsyncConnection, session_id: int) -> list[Player]:
    async with conn.cursor(row_factory=class_row(Player)) as cur:
        await cur.execute(
            """
            select id, session_id, name, partner_id, queued_at, sitting_out, left_at from players
            where session_id = %s
            and left_at is null
            and not exists (
              select 1 from games
              where games.ended_at is null
              and players.id in (
                team_a_player1_id, team_a_player2_id,
                team_b_player1_id, team_b_player2_id
              )
            )
            order by queued_at, id
            """,
            (session_id,),
        )
        return await cur.fetchall()


async def requeue_players(conn: AsyncConnection, player_ids: list[int]) -> None:
    await conn.execute(
        "update players set queued_at = now() where id = any(%s)", (player_ids,)
    )


async def get_player(
    conn: AsyncConnection, session_id: int, player_id: int
) -> Player | None:
    async with conn.cursor(row_factory=class_row(Player)) as cur:
        await cur.execute(
            """
            select * from players
            where id = %s and session_id = %s and left_at is null
            """,
            (player_id, session_id),
        )
        return await cur.fetchone()


# "%s in (id, partner_id)" matches the player and, if they have one, their partner.


async def move_to_front(conn: AsyncConnection, player: Player) -> None:
    await conn.execute(
        """
        update players
        set queued_at = (
          select min(queued_at) - interval '1 millisecond'
          from players
          where session_id = %s
        )
        where %s in (id, partner_id)
        """,
        (player.session_id, player.id),
    )


async def sit_out(conn: AsyncConnection, player: Player) -> None:
    await conn.execute(
        "update players set sitting_out = true where %s in (id, partner_id)",
        (player.id,),
    )


async def come_back(conn: AsyncConnection, player: Player) -> None:
    await conn.execute(
        """
        update players
        set sitting_out = false, queued_at = now()
        where %s in (id, partner_id) and sitting_out
        """,
        (player.id,),
    )


async def lock_partners(conn: AsyncConnection, player: Player, partner: Player) -> None:
    await conn.execute(
        """
        update players
        set partner_id = case when id = %s then %s else %s end
        where id in (%s, %s)
        """,
        (player.id, partner.id, player.id, player.id, partner.id),
    )


async def unlock_partners(conn: AsyncConnection, player: Player) -> None:
    await conn.execute(
        "update players set partner_id = null where %s in (id, partner_id)",
        (player.id,),
    )


async def leave_session(conn: AsyncConnection, player: Player) -> None:
    await unlock_partners(conn, player)
    await conn.execute("update players set left_at = now() where id = %s", (player.id,))
