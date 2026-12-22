<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Setting extends Model
{
    protected $fillable = ['business_id', 'outlet_id', 'group', 'key', 'value'];
}
