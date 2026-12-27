import { useContacts } from "../api/queries";
import { ContactsTable } from "../components/ContactsTable";
import { Loaded } from "../components/PageState";

export function Contacts() {
  return (
    <>
      <h1>Contacts</h1>
      <Loaded query={useContacts()}>{(contacts) => <ContactsTable contacts={contacts} />}</Loaded>
    </>
  );
}
