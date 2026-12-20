fn main() {
    let typed = String::from("Ada");
    let name = if typed.is_empty() {
        String::from("Tuerca")
    } else {
        typed
    };
    println!("Hola, {name}");
}
