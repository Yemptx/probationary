import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { mockCoreValues, mockSites } from '@/lib/data';

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight font-headline">Settings</h1>

      <Tabs defaultValue="branding">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="branding">Branding</TabsTrigger>
          <TabsTrigger value="values">Core Values</TabsTrigger>
          <TabsTrigger value="sites">Work Sites</TabsTrigger>
        </TabsList>
        <TabsContent value="branding">
          <Card>
            <CardHeader>
              <CardTitle>Branding</CardTitle>
              <CardDescription>Customize the look and feel of the application.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="logo">Logo</Label>
                <Input id="logo" type="file" />
                <p className="text-sm text-muted-foreground">Upload your company logo (PNG, JPG, SVG).</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                 <div className="space-y-2">
                    <Label htmlFor="primary-color">Primary Color</Label>
                    <Input id="primary-color" defaultValue="#008080" />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="accent-color">Accent Color</Label>
                    <Input id="accent-color" defaultValue="#FAA500" />
                </div>
              </div>
              <Button>Save Branding</Button>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="values">
          <Card>
            <CardHeader>
              <CardTitle>Core Values</CardTitle>
              <CardDescription>Manage the company core values used in performance assessments.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                {mockCoreValues.map(value => (
                  <div key={value.id} className="p-3 rounded-md border bg-muted/50">
                    <p className="font-semibold">{value.value}</p>
                    <p className="text-sm text-muted-foreground">{value.description}</p>
                  </div>
                ))}
              </div>
               <div className="p-4 border border-dashed rounded-lg space-y-4">
                  <h3 className="font-semibold">Add New Core Value</h3>
                  <div className="space-y-2">
                      <Label htmlFor="value-name">Value</Label>
                      <Input id="value-name" placeholder="e.g., Customer Obsession"/>
                  </div>
                   <div className="space-y-2">
                      <Label htmlFor="value-desc">Description</Label>
                      <Textarea id="value-desc" placeholder="Describe what this value means in practice."/>
                  </div>
                  <Button>Add Value</Button>
               </div>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="sites">
          <Card>
            <CardHeader>
              <CardTitle>Work Sites</CardTitle>
              <CardDescription>Manage the list of company locations.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <ul className="space-y-2">
                    {mockSites.map(site => (
                        <li key={site.id} className="flex items-center justify-between p-3 rounded-md border bg-muted/50">
                            <span className="font-medium">{site.name}</span>
                            <Button variant="ghost" size="sm">Remove</Button>
                        </li>
                    ))}
                </ul>
                <div className="flex gap-2">
                    <Input placeholder="Add a new site name..."/>
                    <Button>Add Site</Button>
                </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
