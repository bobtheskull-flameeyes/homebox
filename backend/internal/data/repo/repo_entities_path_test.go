package repo

import (
	"context"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// A sub-item's breadcrumb path must type each ancestor by its real
// entity type: the parent item is an "item" (so the breadcrumb links to
// /item/<id>, with maintenance), the containing location a "location".
// PathForEntity used to hard-code every entry as a location.
func TestEntityRepository_PathForEntity_TypesAncestors(t *testing.T) {
	ctx := context.Background()
	f := newLocationFixture(t, "path-types-ancestors")

	parent, err := tRepos.Entities.Create(ctx, f.gid, EntityCreate{
		Name: testParentName, EntityTypeID: f.itemType, ParentID: f.attic.ID,
	})
	require.NoError(t, err)

	child, err := tRepos.Entities.Create(ctx, f.gid, EntityCreate{
		Name: testChildName, EntityTypeID: f.itemType, ParentID: parent.ID,
	})
	require.NoError(t, err)

	path, err := tRepos.Entities.PathForEntity(ctx, f.gid, child.ID)
	require.NoError(t, err)
	require.Len(t, path, 3)

	assert.Equal(t, f.attic.ID, path[0].ID)
	assert.Equal(t, EntityPathTypeLocation, path[0].Type)
	assert.Equal(t, parent.ID, path[1].ID)
	assert.Equal(t, EntityPathTypeItem, path[1].Type)
	assert.Equal(t, child.ID, path[2].ID)
	assert.Equal(t, EntityPathTypeItem, path[2].Type)
}
