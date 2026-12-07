"""Create weather_records table.

Revision ID: 0001_create_weather_records
Revises:
Create Date: 2026-12-08
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0001_create_weather_records"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "weather_records",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("location_name", sa.String(length=200), nullable=False),
        sa.Column("country", sa.String(length=120), nullable=True),
        sa.Column("latitude", sa.Float(), nullable=False),
        sa.Column("longitude", sa.Float(), nullable=False),
        sa.Column("start_date", sa.Date(), nullable=False),
        sa.Column("end_date", sa.Date(), nullable=False),
        sa.Column(
            "weather_data",
            postgresql.JSONB(astext_type=sa.Text()).with_variant(sa.JSON(), "sqlite"),
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "location_name",
            "latitude",
            "longitude",
            "start_date",
            "end_date",
            name="uq_weather_records_location_dates",
        ),
    )
    op.create_index(
        "ix_weather_records_location_name",
        "weather_records",
        ["location_name"],
        unique=False,
    )
    op.create_index(
        "ix_weather_records_created_at",
        "weather_records",
        ["created_at"],
        unique=False,
    )
    op.create_index(
        "ix_weather_records_coords",
        "weather_records",
        ["latitude", "longitude"],
        unique=False,
    )
    op.create_index(
        "ix_weather_records_dates",
        "weather_records",
        ["start_date", "end_date"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_weather_records_dates", table_name="weather_records")
    op.drop_index("ix_weather_records_coords", table_name="weather_records")
    op.drop_index("ix_weather_records_created_at", table_name="weather_records")
    op.drop_index("ix_weather_records_location_name", table_name="weather_records")
    op.drop_table("weather_records")
