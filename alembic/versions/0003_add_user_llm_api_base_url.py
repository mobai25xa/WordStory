"""add user llm api base url

Revision ID: 0003_add_user_llm_api_base_url
Revises: 0002_add_user_llm_settings
Create Date: 2026-04-05
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0003_add_user_llm_api_base_url"
down_revision: Union[str, None] = "0002_add_user_llm_settings"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    column_names = {column["name"] for column in inspector.get_columns("user")}

    if "llm_api_base_url" not in column_names:
        op.add_column("user", sa.Column("llm_api_base_url", sa.String(length=500), nullable=True))


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    column_names = {column["name"] for column in inspector.get_columns("user")}

    if "llm_api_base_url" in column_names:
        op.drop_column("user", "llm_api_base_url")
