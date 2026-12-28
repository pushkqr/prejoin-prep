resource "aws_dynamodb_table" "ref_table" {
  name         = "pushkqr-prejoin-table"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "id"

  attribute {
    name = "id"
    type = "S"
  }
}
