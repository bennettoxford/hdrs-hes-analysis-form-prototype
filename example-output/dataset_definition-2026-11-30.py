from ehrql import create_dataset, case, when
from ehrql.tables.national_sde import artificial_hes_apc_2425

dataset = create_dataset()

hes_apc_source = artificial_hes_apc_2425
hes_apc = hes_apc_source.where(hes_apc_source.fde == 1).where(
    hes_apc_source.diag_4_01.is_in(
        ["I110", "I255", "I420", "I429", "I500", "I501", "I509"]
    )
)

dataset.define_population(hes_apc.exists_for_patient())

dataset.add_event_table(
    "apc",
    method_of_admission_admimeth_standard_breakdown_elective_emergency_other=case(
        when(hes_apc.admimeth.is_in(["11", "12", "13"])).then("elective"),
        when(
            hes_apc.admimeth.is_in(
                ["21", "22", "23", "24", "25", "28", "2A", "2B", "2C", "2D"]
            )
        ).then("emergency"),
        when(hes_apc.admimeth.is_in(["31", "32", "81", "82", "83"])).then("other"),
        otherwise="unknown",
    ),
    diagnosis_primary_primary_diagnosis_4_character_diag_4_01=hes_apc.diag_4_01,
    procode5=hes_apc.procode5,
    sitret=hes_apc.sitret,
)
