"""add user llm settings

Revision ID: 0002_add_user_llm_settings
Revises: 0001_initial_schema
Create Date: 2026-04-05
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0002_add_user_llm_settings"
down_revision: Union[str, None] = "0001_initial_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    column_names = {column["name"] for column in inspector.get_columns("user")}

    if "llm_api_key" not in column_names:
        op.add_column("user", sa.Column("llm_api_key", sa.String(length=500), nullable=True))
    if "llm_model" not in column_names:
        op.add_column("user", sa.Column("llm_model", sa.String(length=100), nullable=True))


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    column_names = {column["name"] for column in inspector.get_columns("user")}

    if "llm_model" in column_names:
        op.drop_column("user", "llm_model")
    if "llm_api_key" in column_names:
        op.drop_column("user", "llm_api_key")
