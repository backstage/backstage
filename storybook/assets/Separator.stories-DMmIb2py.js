import{j as e,B as d,p as x}from"./iframe-XwtndbO8.js";import{S as r}from"./Separator-GDeTIUA_.js";import{F as l}from"./Flex-Bcr-Qd-p.js";import{T as t}from"./Text-DV8YMRKW.js";import{B as c}from"./Button-oqdnReJ3.js";import"./preload-helper-PPVm8Dsz.js";import"./Separator-DW7Sd7_c.js";import"./utils-BhIf5lxl.js";import"./useObjectRef-BEP1v8vl.js";import"./filterDOMProps-CpuExmp7.js";import"./openLink-BRPB1VdZ.js";import"./CollectionBuilder-CVyZXGDc.js";import"./Hidden-Bc8osCFO.js";import"./Button-DaLl8OOj.js";import"./Label-B9lWQlbY.js";import"./useLabel-rfs9Oqx0.js";import"./useLabels-B9dVp-_0.js";import"./number-CChR3gIQ.js";import"./I18nProvider-DJq88i7z.js";import"./useButton-Cxkueug1.js";import"./usePress-DQK1N1pn.js";import"./textSelection-DTK5H4H6.js";import"./getMetaValue-BnQKwjI_.js";import"./useFocusRing-CraH8IUt.js";import"./useHover-DIsnItk4.js";import"./index-DU8jizSs.js";const a=x.meta({title:"Backstage UI/Separator",component:r,parameters:{docs:{description:{component:"A thin line that visually and semantically separates content. Use it horizontally between stacked sections or vertically between items placed side by side."}}},argTypes:{orientation:{control:"radio",options:["horizontal","vertical"]}},args:{orientation:"horizontal"}}),o=a.story({render:m=>e.jsxs(l,{direction:"column",gap:"4",children:[e.jsx(t,{children:"Content above the separator"}),e.jsx(r,{...m}),e.jsx(t,{children:"Content below the separator"})]})}),n=a.story({render:()=>e.jsxs(d,{style:{maxWidth:"24rem"},children:[e.jsx(t,{as:"h3",variant:"title-x-small",children:"Backstage UI"}),e.jsx(t,{as:"p",color:"secondary",children:"A component library for building developer portals."}),e.jsx(r,{my:"4"}),e.jsx(t,{as:"p",children:"Components, layout primitives, and design tokens for Backstage apps and plugins."})]})}),i=a.story({render:()=>e.jsxs(l,{align:"center",gap:"3",children:[e.jsx(t,{children:"Overview"}),e.jsx(r,{orientation:"vertical"}),e.jsx(t,{children:"Docs"}),e.jsx(r,{orientation:"vertical"}),e.jsx(t,{children:"Dependencies"})]})}),s=a.story({render:()=>e.jsxs(l,{align:"center",gap:"2",children:[e.jsx(c,{variant:"tertiary",children:"Edit"}),e.jsx(c,{variant:"tertiary",children:"Duplicate"}),e.jsx(r,{orientation:"vertical",my:"1"}),e.jsx(c,{variant:"tertiary",children:"Delete"})]})}),p=a.story({render:()=>e.jsxs(l,{direction:"column",style:{maxWidth:"24rem"},children:[e.jsx(t,{children:"Default spacing is controlled by the surrounding layout."}),e.jsx(r,{}),e.jsx(t,{children:"Margin utility props add space around the separator."}),e.jsx(r,{my:"6"}),e.jsx(t,{children:"This paragraph follows a separator with a larger margin."})]})});o.input.parameters={...o.input.parameters,docs:{...o.input.parameters?.docs,source:{originalSource:`meta.story({
  render: args => <Flex direction="column" gap="4">
      <Text>Content above the separator</Text>
      <Separator {...args} />
      <Text>Content below the separator</Text>
    </Flex>
})`,...o.input.parameters?.docs?.source}}};n.input.parameters={...n.input.parameters,docs:{...n.input.parameters?.docs,source:{originalSource:`meta.story({
  render: () => <Box style={{
    maxWidth: '24rem'
  }}>
      <Text as="h3" variant="title-x-small">
        Backstage UI
      </Text>
      <Text as="p" color="secondary">
        A component library for building developer portals.
      </Text>
      <Separator my="4" />
      <Text as="p">
        Components, layout primitives, and design tokens for Backstage apps and
        plugins.
      </Text>
    </Box>
})`,...n.input.parameters?.docs?.source}}};i.input.parameters={...i.input.parameters,docs:{...i.input.parameters?.docs,source:{originalSource:`meta.story({
  render: () => <Flex align="center" gap="3">
      <Text>Overview</Text>
      <Separator orientation="vertical" />
      <Text>Docs</Text>
      <Separator orientation="vertical" />
      <Text>Dependencies</Text>
    </Flex>
})`,...i.input.parameters?.docs?.source}}};s.input.parameters={...s.input.parameters,docs:{...s.input.parameters?.docs,source:{originalSource:`meta.story({
  render: () => <Flex align="center" gap="2">
      <Button variant="tertiary">Edit</Button>
      <Button variant="tertiary">Duplicate</Button>
      <Separator orientation="vertical" my="1" />
      <Button variant="tertiary">Delete</Button>
    </Flex>
})`,...s.input.parameters?.docs?.source}}};p.input.parameters={...p.input.parameters,docs:{...p.input.parameters?.docs,source:{originalSource:`meta.story({
  render: () => <Flex direction="column" style={{
    maxWidth: '24rem'
  }}>
      <Text>Default spacing is controlled by the surrounding layout.</Text>
      <Separator />
      <Text>Margin utility props add space around the separator.</Text>
      <Separator my="6" />
      <Text>This paragraph follows a separator with a larger margin.</Text>
    </Flex>
})`,...p.input.parameters?.docs?.source}}};const _=["Default","Horizontal","Vertical","VerticalBetweenActions","WithMargin"];export{o as Default,n as Horizontal,i as Vertical,s as VerticalBetweenActions,p as WithMargin,_ as __namedExportsOrder};
