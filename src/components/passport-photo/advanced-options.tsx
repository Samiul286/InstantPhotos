'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { Settings, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react'
import { usePassportStore } from '@/store/passport-store'
import { cn } from '@/lib/utils'

export function AdvancedOptions() {
  const { advancedSettings, updateAdvancedSettings, ui, setUIState } = usePassportStore()
  const [expanded, setExpanded] = useState(false)

  const handleReset = () => {
    updateAdvancedSettings({
      width: 400,
      height: 400,
      spacing: 25,
      border: 2
    })
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader 
        className="cursor-pointer select-none"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-muted-foreground" />
            <div>
              <CardTitle className="text-base">Advanced Options</CardTitle>
              <CardDescription className="text-sm">
                Customize photo dimensions, spacing, and border
              </CardDescription>
            </div>
          </div>
          <Button variant="ghost" size="icon" className="shrink-0">
            {expanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </Button>
        </div>
      </CardHeader>
      
      <div className={cn(
        "grid transition-all duration-300",
        expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
      )}>
        <div className="overflow-hidden">
          <CardContent className="pt-0 space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {/* Width */}
              <div className="space-y-2">
                <Label htmlFor="width" className="text-sm">Width (px)</Label>
                <Input
                  id="width"
                  type="number"
                  value={advancedSettings.width}
                  onChange={(e) => updateAdvancedSettings({ width: parseInt(e.target.value) || 400 })}
                  min={100}
                  max={1000}
                  className="w-full"
                />
                <p className="text-xs text-muted-foreground">Default: 400px</p>
              </div>

              {/* Height */}
              <div className="space-y-2">
                <Label htmlFor="height" className="text-sm">Height (px)</Label>
                <Input
                  id="height"
                  type="number"
                  value={advancedSettings.height}
                  onChange={(e) => updateAdvancedSettings({ height: parseInt(e.target.value) || 400 })}
                  min={100}
                  max={1000}
                  className="w-full"
                />
                <p className="text-xs text-muted-foreground">Default: 400px</p>
              </div>

              {/* Spacing */}
              <div className="space-y-2">
                <Label htmlFor="spacing" className="text-sm">Spacing (px)</Label>
                <Input
                  id="spacing"
                  type="number"
                  value={advancedSettings.spacing}
                  onChange={(e) => updateAdvancedSettings({ spacing: parseInt(e.target.value) || 25 })}
                  min={0}
                  max={100}
                  className="w-full"
                />
                <p className="text-xs text-muted-foreground">Between photos</p>
              </div>

              {/* Border */}
              <div className="space-y-2">
                <Label htmlFor="border" className="text-sm">Border (px)</Label>
                <Input
                  id="border"
                  type="number"
                  value={advancedSettings.border}
                  onChange={(e) => updateAdvancedSettings({ border: parseInt(e.target.value) || 2 })}
                  min={0}
                  max={20}
                  className="w-full"
                />
                <p className="text-xs text-muted-foreground">Around each photo</p>
              </div>
            </div>

            {/* Quick presets */}
            <div className="space-y-3">
              <Label className="text-sm font-medium">Quick Presets</Label>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => updateAdvancedSettings({ width: 351, height: 450 })}
                >
                  35mm × 45mm
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => updateAdvancedSettings({ width: 400, height: 400 })}
                >
                  Square 4×4cm
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => updateAdvancedSettings({ width: 384, height: 472 })}
                >
                  Passport Standard
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => updateAdvancedSettings({ width: 514, height: 514 })}
                >
                  US Visa 2×2"
                </Button>
              </div>
            </div>

            {/* Spacing slider */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">Photo Spacing</Label>
                <span className="text-sm text-muted-foreground">{advancedSettings.spacing}px</span>
              </div>
              <Slider
                value={[advancedSettings.spacing]}
                onValueChange={([value]) => updateAdvancedSettings({ spacing: value })}
                min={0}
                max={50}
                step={1}
                className="w-full"
              />
            </div>

            {/* Border slider */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">Border Thickness</Label>
                <span className="text-sm text-muted-foreground">{advancedSettings.border}px</span>
              </div>
              <Slider
                value={[advancedSettings.border]}
                onValueChange={([value]) => updateAdvancedSettings({ border: value })}
                min={0}
                max={10}
                step={1}
                className="w-full"
              />
            </div>

            {/* Reset button */}
            <div className="flex justify-end">
              <Button variant="outline" size="sm" onClick={handleReset}>
                <RotateCcw className="h-4 w-4 mr-2" />
                Reset to Defaults
              </Button>
            </div>
          </CardContent>
        </div>
      </div>
    </Card>
  )
}
