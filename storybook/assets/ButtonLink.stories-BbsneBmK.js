import{j as t,p as x}from"./iframe-CzZVRZU0.js";import{T as g}from"./TestRouter-Dn0y_k0l.js";import{B as r}from"./ButtonLink-DQ9K-S5M.js";import{T as i,r as m}from"./index-YyiY8xHO.js";import{F as a}from"./Flex-BXb_-QK2.js";import{B as h}from"./BUIProvider-Bb_6HSyR.js";import"./preload-helper-PPVm8Dsz.js";import"./index-pZYksnOW.js";import"./Link-B7obGUOt.js";import"./utils-DZzIAWh6.js";import"./useObjectRef-89ppGZMi.js";import"./useLink-HUP6JPDy.js";import"./filterDOMProps-B6383Y8d.js";import"./openLink-DRaBfkjW.js";import"./usePress-DW0hSUIG.js";import"./textSelection-COJG_F_x.js";import"./getMetaValue-BkI76IN5.js";import"./useFocusRing-B2jgP_4t.js";import"./useHover-Cyo48DyX.js";import"./getNodeText-C652NITt.js";import"./BUIRoutingProvider-oc5cuWqF.js";const e=x.meta({title:"Backstage UI/ButtonLink",component:r,decorators:[n=>t.jsx(g,{children:t.jsx(h,{children:t.jsx(n,{})})})],argTypes:{size:{control:"select",options:["small","medium"]},variant:{control:"select",options:["primary","secondary"]}}}),o=e.story({args:{children:"Button"}}),s=e.story({render:()=>t.jsxs(a,{align:"center",children:[t.jsx(r,{iconStart:t.jsx(i,{}),variant:"primary",href:"https://ui.backstage.io",target:"_blank",children:"Button"}),t.jsx(r,{iconStart:t.jsx(i,{}),variant:"secondary",href:"https://ui.backstage.io",target:"_blank",children:"Button"}),t.jsx(r,{iconStart:t.jsx(i,{}),variant:"tertiary",href:"https://ui.backstage.io",target:"_blank",children:"Button"})]})}),c=e.story({args:{children:"Button"},render:()=>t.jsxs(a,{align:"center",children:[t.jsx(r,{size:"small",iconStart:t.jsx(i,{}),children:"Small"}),t.jsx(r,{size:"medium",iconStart:t.jsx(i,{}),children:"Medium"})]})}),u=e.story({args:{children:"Button"},render:n=>t.jsxs(a,{align:"center",children:[t.jsx(r,{...n,iconStart:t.jsx(i,{})}),t.jsx(r,{...n,iconEnd:t.jsx(m,{})}),t.jsx(r,{...n,iconStart:t.jsx(i,{}),iconEnd:t.jsx(m,{})})]})}),d=e.story({args:{children:"Button"},render:n=>t.jsxs(a,{direction:"column",gap:"4",style:{width:"300px"},children:[t.jsx(r,{...n,iconStart:t.jsx(i,{})}),t.jsx(r,{...n,iconEnd:t.jsx(m,{})}),t.jsx(r,{...n,iconStart:t.jsx(i,{}),iconEnd:t.jsx(m,{})})]})}),p=e.story({render:()=>t.jsxs(a,{direction:"row",gap:"4",children:[t.jsx(r,{variant:"primary",isDisabled:!0,children:"Primary"}),t.jsx(r,{variant:"secondary",isDisabled:!0,children:"Secondary"}),t.jsx(r,{variant:"tertiary",isDisabled:!0,children:"Tertiary"})]})}),l=e.story({args:{children:"Button",variant:{initial:"primary",sm:"secondary"},size:{xs:"small",sm:"medium"}}});o.input.parameters={...o.input.parameters,docs:{...o.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    children: 'Button'
  }
})`,...o.input.parameters?.docs?.source}}};s.input.parameters={...s.input.parameters,docs:{...s.input.parameters?.docs,source:{originalSource:`meta.story({
  render: () => <Flex align="center">
      <ButtonLink iconStart={<RiCloudLine />} variant="primary" href="https://ui.backstage.io" target="_blank">
        Button
      </ButtonLink>
      <ButtonLink iconStart={<RiCloudLine />} variant="secondary" href="https://ui.backstage.io" target="_blank">
        Button
      </ButtonLink>
      <ButtonLink iconStart={<RiCloudLine />} variant="tertiary" href="https://ui.backstage.io" target="_blank">
        Button
      </ButtonLink>
    </Flex>
})`,...s.input.parameters?.docs?.source}}};c.input.parameters={...c.input.parameters,docs:{...c.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    children: 'Button'
  },
  render: () => <Flex align="center">
      <ButtonLink size="small" iconStart={<RiCloudLine />}>
        Small
      </ButtonLink>
      <ButtonLink size="medium" iconStart={<RiCloudLine />}>
        Medium
      </ButtonLink>
    </Flex>
})`,...c.input.parameters?.docs?.source}}};u.input.parameters={...u.input.parameters,docs:{...u.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    children: 'Button'
  },
  render: args => <Flex align="center">
      <ButtonLink {...args} iconStart={<RiCloudLine />} />
      <ButtonLink {...args} iconEnd={<RiArrowRightSLine />} />
      <ButtonLink {...args} iconStart={<RiCloudLine />} iconEnd={<RiArrowRightSLine />} />
    </Flex>
})`,...u.input.parameters?.docs?.source}}};d.input.parameters={...d.input.parameters,docs:{...d.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    children: 'Button'
  },
  render: args => <Flex direction="column" gap="4" style={{
    width: '300px'
  }}>
      <ButtonLink {...args} iconStart={<RiCloudLine />} />
      <ButtonLink {...args} iconEnd={<RiArrowRightSLine />} />
      <ButtonLink {...args} iconStart={<RiCloudLine />} iconEnd={<RiArrowRightSLine />} />
    </Flex>
})`,...d.input.parameters?.docs?.source}}};p.input.parameters={...p.input.parameters,docs:{...p.input.parameters?.docs,source:{originalSource:`meta.story({
  render: () => <Flex direction="row" gap="4">
      <ButtonLink variant="primary" isDisabled>
        Primary
      </ButtonLink>
      <ButtonLink variant="secondary" isDisabled>
        Secondary
      </ButtonLink>
      <ButtonLink variant="tertiary" isDisabled>
        Tertiary
      </ButtonLink>
    </Flex>
})`,...p.input.parameters?.docs?.source}}};l.input.parameters={...l.input.parameters,docs:{...l.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    children: 'Button',
    variant: {
      initial: 'primary',
      sm: 'secondary'
    },
    size: {
      xs: 'small',
      sm: 'medium'
    }
  }
})`,...l.input.parameters?.docs?.source}}};const P=["Default","Variants","Sizes","WithIcons","FullWidth","Disabled","Responsive"];export{o as Default,p as Disabled,d as FullWidth,l as Responsive,c as Sizes,s as Variants,u as WithIcons,P as __namedExportsOrder};
