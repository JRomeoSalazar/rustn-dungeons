fn main() {
    let mut bag = String::from("farol");
    bag.push_str(", cuerda");
    let label = format!("Bolsa: {bag}");
    println!("{label}");

    if bag.is_empty() {
        println!("No llevas nada.");
    } else if bag == "farol, cuerda" {
        println!("Equipo completo.");
    }
}
