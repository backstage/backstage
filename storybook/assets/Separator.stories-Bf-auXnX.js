import{j as e,B as d,p as x}from"./iframe-DkKyqtnf.js";import{S as r}from"./Separator-KU3Ajr1R.js";import{F as l}from"./Flex-DKOpx5VW.js";import{T as t}from"./Text-DDAP62WX.js";import{B as c}from"./Button-C-u4d7Ho.js";import"./preload-helper-PPVm8Dsz.js";import"./Separator-LhXD5hR-.js";import"./utils-DAGpLBEk.js";import"./useObjectRef-D8wa8JNz.js";import"./filterDOMProps-DcWVPh56.js";import"./openLink-DpG4Olxn.js";import"./CollectionBuilder-95Frlkyq.js";import"./Hidden-DqQ5SiCo.js";import"./Button-Dpk0USjr.js";import"./Label-CrQC5z4q.js";import"./useLabel-DzPhVi9R.js";import"./useLabels-C8sp1NFZ.js";import"./number-CdWKSGu_.js";import"./I18nProvider-DLmjN-vw.js";import"./useButton-D7J8RYWt.js";import"./usePress-8ZS98_rM.js";import"./textSelection-DTeEebRz.js";import"./getMetaValue-BR4Hvyy1.js";import"./useFocusRing-vAAO4-NG.js";import"./useHover-D7f4NjlW.js";import"./index-cilE16dX.js";const a=x.meta({title:"Backstage UI/Separator",component:r,parameters:{docs:{description:{component:"A thin line that visually and semantically separates content. Use it horizontally between stacked sections or vertically between items placed side by side."}}},argTypes:{orientation:{control:"radio",options:["horizontal","vertical"]}},args:{orientation:"horizontal"}}),o=a.story({render:m=>e.jsxs(l,{direction:"column",gap:"4",children:[e.jsx(t,{children:"Content above the separator"}),e.jsx(r,{...m}),e.jsx(t,{children:"Content below the separator"})]})}),n=a.story({render:()=>e.jsxs(d,{style:{maxWidth:"24rem"},children:[e.jsx(t,{as:"h3",variant:"title-x-small",children:"Backstage UI"}),e.jsx(t,{as:"p",color:"secondary",children:"A component library for building developer portals."}),e.jsx(r,{my:"4"}),e.jsx(t,{as:"p",children:"Components, layout primitives, and design tokens for Backstage apps and plugins."})]})}),i=a.story({render:()=>e.jsxs(l,{align:"center",gap:"3",children:[e.jsx(t,{children:"Overview"}),e.jsx(r,{orientation:"vertical"}),e.jsx(t,{children:"Docs"}),e.jsx(r,{orientation:"vertical"}),e.jsx(t,{children:"Dependencies"})]})}),s=a.story({render:()=>e.jsxs(l,{align:"center",gap:"2",children:[e.jsx(c,{variant:"tertiary",children:"Edit"}),e.jsx(c,{variant:"tertiary",children:"Duplicate"}),e.jsx(r,{orientation:"vertical",my:"1"}),e.jsx(c,{variant:"tertiary",children:"Delete"})]})}),p=a.story({render:()=>e.jsxs(l,{direction:"column",style:{maxWidth:"24rem"},children:[e.jsx(t,{children:"Default spacing is controlled by the surrounding layout."}),e.jsx(r,{}),e.jsx(t,{children:"Margin utility props add space around the separator."}),e.jsx(r,{my:"6"}),e.jsx(t,{children:"This paragraph follows a separator with a larger margin."})]})});o.input.parameters={...o.input.parameters,docs:{...o.input.parameters?.docs,source:{originalSource:`meta.story({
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
