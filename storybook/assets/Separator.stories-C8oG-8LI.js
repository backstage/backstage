import{j as e,B as d,p as x}from"./iframe-DXvAtda5.js";import{S as r}from"./Separator-DcxtKJlx.js";import{F as l}from"./Flex-BJUi2BSY.js";import{T as t}from"./Text-BSeK4OZF.js";import{B as c}from"./Button-DuIpngb0.js";import"./preload-helper-PPVm8Dsz.js";import"./Separator-D1TuKt7w.js";import"./utils-Bga1-uOR.js";import"./useObjectRef-wHoPpimG.js";import"./filterDOMProps-DzeXo6cy.js";import"./openLink-Da7g8WYq.js";import"./CollectionBuilder-D_YEq4sd.js";import"./Hidden-DhrdMs0X.js";import"./Button-X6elNmXA.js";import"./Label-BSRKOKld.js";import"./useLabel-heqvPofe.js";import"./useLabels-Dzaf_Ys2.js";import"./number-DcfOZPCE.js";import"./I18nProvider-B8bvFX8m.js";import"./useButton-DseO0ZLt.js";import"./usePress-BEZxqAJw.js";import"./textSelection-BZHo5VIM.js";import"./getMetaValue-D1gcLit6.js";import"./useFocusRing-BGrHBbr3.js";import"./useHover-qlqx_1DC.js";import"./index-fjc1K7Qq.js";const a=x.meta({title:"Backstage UI/Separator",component:r,parameters:{docs:{description:{component:"A thin line that visually and semantically separates content. Use it horizontally between stacked sections or vertically between items placed side by side."}}},argTypes:{orientation:{control:"radio",options:["horizontal","vertical"]}},args:{orientation:"horizontal"}}),o=a.story({render:m=>e.jsxs(l,{direction:"column",gap:"4",children:[e.jsx(t,{children:"Content above the separator"}),e.jsx(r,{...m}),e.jsx(t,{children:"Content below the separator"})]})}),n=a.story({render:()=>e.jsxs(d,{style:{maxWidth:"24rem"},children:[e.jsx(t,{as:"h3",variant:"title-x-small",children:"Backstage UI"}),e.jsx(t,{as:"p",color:"secondary",children:"A component library for building developer portals."}),e.jsx(r,{my:"4"}),e.jsx(t,{as:"p",children:"Components, layout primitives, and design tokens for Backstage apps and plugins."})]})}),i=a.story({render:()=>e.jsxs(l,{align:"center",gap:"3",children:[e.jsx(t,{children:"Overview"}),e.jsx(r,{orientation:"vertical"}),e.jsx(t,{children:"Docs"}),e.jsx(r,{orientation:"vertical"}),e.jsx(t,{children:"Dependencies"})]})}),s=a.story({render:()=>e.jsxs(l,{align:"center",gap:"2",children:[e.jsx(c,{variant:"tertiary",children:"Edit"}),e.jsx(c,{variant:"tertiary",children:"Duplicate"}),e.jsx(r,{orientation:"vertical",my:"1"}),e.jsx(c,{variant:"tertiary",children:"Delete"})]})}),p=a.story({render:()=>e.jsxs(l,{direction:"column",style:{maxWidth:"24rem"},children:[e.jsx(t,{children:"Default spacing is controlled by the surrounding layout."}),e.jsx(r,{}),e.jsx(t,{children:"Margin utility props add space around the separator."}),e.jsx(r,{my:"6"}),e.jsx(t,{children:"This paragraph follows a separator with a larger margin."})]})});o.input.parameters={...o.input.parameters,docs:{...o.input.parameters?.docs,source:{originalSource:`meta.story({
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
