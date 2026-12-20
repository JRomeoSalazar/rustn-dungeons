fn main() {
    let blade = String::from("sierra");
    let blade = sharpen(blade);
    println!("Tengo una {blade}");
}

fn sharpen(tool: String) -> String {
    format!("{tool} afilada")
}
