package repo

import (
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/sysadminsmedia/homebox/backend/internal/data/ent"
)

// The identification fields live on EntitySummary (embedded in EntityOut) so
// list/table views can show manufacturer/model/serial columns without a
// per-item detail fetch.
func TestMapEntitySummary_IdentificationFields(t *testing.T) {
	summary := mapEntitySummary(&ent.Entity{
		Manufacturer: "ExampleCorp",
		ModelNumber:  "EX-100",
		SerialNumber: "SN123",
	})

	assert.Equal(t, "ExampleCorp", summary.Manufacturer)
	assert.Equal(t, "EX-100", summary.ModelNumber)
	assert.Equal(t, "SN123", summary.SerialNumber)

	out := mapEntityOut(&ent.Entity{
		Manufacturer: "ExampleCorp",
		ModelNumber:  "EX-100",
		SerialNumber: "SN123",
	})
	assert.Equal(t, "ExampleCorp", out.Manufacturer)
	assert.Equal(t, "EX-100", out.ModelNumber)
	assert.Equal(t, "SN123", out.SerialNumber)
}
