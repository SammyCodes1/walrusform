module walrusform::walrusform {
    use sui::object::{Self, UID};
    use sui::tx_context::{Self, TxContext};
    use sui::transfer;
    use sui::table::{Self, Table};
    use sui::clock::{Self, Clock};
    use std::string::{Self, String};
    use sui::event;

    /// FormRegistry shared object that stores form entries.
    public struct FormRegistry has key {
        id: UID,
        forms: Table<String, FormEntry>,
        total_forms: u64,
    }

    /// FormEntry stored inside the registry's table.
    public struct FormEntry has store {
        form_id: String,
        schema_blob_id: String,
        owner: address,
        created_at: u64,
        is_published: bool,
        submission_index_blob_id: String,
    }

    /// FormCap capability object given to the form creator.
    public struct FormCap has key, store {
        id: UID,
        form_id: String,
        owner: address,
    }

    /// Initializer function called on deployment to share the global registry.
    fun init(ctx: &mut TxContext) {
        create_registry(ctx);
    }

    /// Creates the FormRegistry and shares it as a global shared object.
    entry fun create_registry(ctx: &mut TxContext) {
        let registry = FormRegistry {
            id: object::new(ctx),
            forms: table::new(ctx),
            total_forms: 0,
        };
        transfer::share_object(registry);
    }

    /// Registers a new form under a unique ID.
    entry fun register_form(
        registry: &mut FormRegistry,
        form_id_bytes: vector<u8>,
        schema_blob_id_bytes: vector<u8>,
        clock: &Clock,
        ctx: &mut TxContext
    ) {
        let form_id = string::utf8(form_id_bytes);
        let schema_blob_id = string::utf8(schema_blob_id_bytes);
        let sender = tx_context::sender(ctx);

        let entry = FormEntry {
            form_id,
            schema_blob_id,
            owner: sender,
            created_at: clock::timestamp_ms(clock),
            is_published: false,
            submission_index_blob_id: string::utf8(b""),
        };

        table::add(&mut registry.forms, form_id, entry);

        let cap = FormCap {
            id: object::new(ctx),
            form_id,
            owner: sender,
        };

        transfer::transfer(cap, sender);
        registry.total_forms = registry.total_forms + 1;
    }

    /// Registers and publishes a form in one transaction.
    entry fun create_published_form(
        registry: &mut FormRegistry,
        form_id_bytes: vector<u8>,
        schema_blob_id_bytes: vector<u8>,
        submission_index_blob_id_bytes: vector<u8>,
        clock: &Clock,
        ctx: &mut TxContext
    ) {
        let form_id = string::utf8(form_id_bytes);
        let schema_blob_id = string::utf8(schema_blob_id_bytes);
        let submission_index_blob_id = string::utf8(submission_index_blob_id_bytes);
        let sender = tx_context::sender(ctx);

        let entry = FormEntry {
            form_id,
            schema_blob_id,
            owner: sender,
            created_at: clock::timestamp_ms(clock),
            is_published: true,
            submission_index_blob_id,
        };

        table::add(&mut registry.forms, form_id, entry);

        let cap = FormCap {
            id: object::new(ctx),
            form_id,
            owner: sender,
        };

        transfer::transfer(cap, sender);
        registry.total_forms = registry.total_forms + 1;
    }

    /// Updates the submission index blob ID for a registered form.
    entry fun update_index(
        registry: &mut FormRegistry,
        cap: &FormCap,
        form_id_bytes: vector<u8>,
        new_index_blob_id_bytes: vector<u8>,
        _ctx: &mut TxContext
    ) {
        let form_id = string::utf8(form_id_bytes);
        let new_index_blob_id = string::utf8(new_index_blob_id_bytes);

        assert!(cap.form_id == form_id, 0);

        let entry = table::borrow_mut(&mut registry.forms, form_id);
        entry.submission_index_blob_id = new_index_blob_id;
    }

    /// Sets the publish flag to true.
    entry fun publish_form(
        registry: &mut FormRegistry,
        cap: &FormCap,
        form_id_bytes: vector<u8>,
        _ctx: &mut TxContext
    ) {
        let form_id = string::utf8(form_id_bytes);
        assert!(cap.form_id == form_id, 0);

        let entry = table::borrow_mut(&mut registry.forms, form_id);
        entry.is_published = true;
    }

    public struct ResponseSubmitted has copy, drop {
        form_id: String,
        submission_blob_id: String,
    }

    /// Public function to allow any user to submit a response.
    /// Emits an event instead of insecurely overwriting the global index.
    entry fun submit_response(
        registry: &FormRegistry,
        form_id_bytes: vector<u8>,
        submission_blob_id_bytes: vector<u8>,
        _ctx: &mut TxContext
    ) {
        let form_id = string::utf8(form_id_bytes);
        let submission_blob_id = string::utf8(submission_blob_id_bytes);

        // Ensure form exists
        assert!(table::contains(&registry.forms, form_id), 0);

        sui::event::emit(ResponseSubmitted {
            form_id,
            submission_blob_id,
        });
    }

    /// Returns basic details of a form entry.
    public fun get_form(
        registry: &FormRegistry,
        form_id_bytes: vector<u8>
    ): (String, String, address, bool) {
        let form_id = string::utf8(form_id_bytes);
        let entry = table::borrow(&registry.forms, form_id);
        (entry.schema_blob_id, entry.submission_index_blob_id, entry.owner, entry.is_published)
    }
}
