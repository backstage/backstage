import{j as e,B as d,p as x}from"./iframe-b-099oUY.js";import{S as r}from"./Separator-BzfQ-Q9f.js";import{F as l}from"./Flex-Be1LH5L6.js";import{T as t}from"./Text--7o_2VHz.js";import{B as c}from"./Button-95AzzYWk.js";import"./preload-helper-PPVm8Dsz.js";import"./Separator-B1TOG1Ro.js";import"./utils-BcZOjE46.js";import"./useObjectRef-_cdZxeHN.js";import"./filterDOMProps-BvJXCKk3.js";import"./openLink-CkS9OkJI.js";import"./CollectionBuilder-CZJJtjVk.js";import"./Hidden-MtBgmG93.js";import"./Button-Bv1Wc5wI.js";import"./Label-BpceP1C4.js";import"./useLabel-CzpsDhnF.js";import"./useLabels-8WjaigwA.js";import"./number-D6TiGdqC.js";import"./I18nProvider-WUSs6ely.js";import"./useButton-DCNMhMhO.js";import"./usePress-DwJdzKr6.js";import"./textSelection-f2as41uh.js";import"./getMetaValue-5TgIQIFF.js";import"./useFocusRing-DbrzlkJ5.js";import"./useHover-BrchwSoU.js";import"./index-DCxf5UiJ.js";const a=x.meta({title:"Backstage UI/Separator",component:r,parameters:{docs:{description:{component:"A thin line that visually and semantically separates content. Use it horizontally between stacked sections or vertically between items placed side by side."}}},argTypes:{orientation:{control:"radio",options:["horizontal","vertical"]}},args:{orientation:"horizontal"}}),o=a.story({render:m=>e.jsxs(l,{direction:"column",gap:"4",children:[e.jsx(t,{children:"Content above the separator"}),e.jsx(r,{...m}),e.jsx(t,{children:"Content below the separator"})]})}),n=a.story({render:()=>e.jsxs(d,{style:{maxWidth:"24rem"},children:[e.jsx(t,{as:"h3",variant:"title-x-small",children:"Backstage UI"}),e.jsx(t,{as:"p",color:"secondary",children:"A component library for building developer portals."}),e.jsx(r,{my:"4"}),e.jsx(t,{as:"p",children:"Components, layout primitives, and design tokens for Backstage apps and plugins."})]})}),i=a.story({render:()=>e.jsxs(l,{align:"center",gap:"3",children:[e.jsx(t,{children:"Overview"}),e.jsx(r,{orientation:"vertical"}),e.jsx(t,{children:"Docs"}),e.jsx(r,{orientation:"vertical"}),e.jsx(t,{children:"Dependencies"})]})}),s=a.story({render:()=>e.jsxs(l,{align:"center",gap:"2",children:[e.jsx(c,{variant:"tertiary",children:"Edit"}),e.jsx(c,{variant:"tertiary",children:"Duplicate"}),e.jsx(r,{orientation:"vertical",my:"1"}),e.jsx(c,{variant:"tertiary",children:"Delete"})]})}),p=a.story({render:()=>e.jsxs(l,{direction:"column",style:{maxWidth:"24rem"},children:[e.jsx(t,{children:"Default spacing is controlled by the surrounding layout."}),e.jsx(r,{}),e.jsx(t,{children:"Margin utility props add space around the separator."}),e.jsx(r,{my:"6"}),e.jsx(t,{children:"This paragraph follows a separator with a larger margin."})]})});o.input.parameters={...o.input.parameters,docs:{...o.input.parameters?.docs,source:{originalSource:`meta.story({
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
