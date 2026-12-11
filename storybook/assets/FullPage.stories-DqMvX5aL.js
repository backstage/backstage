import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-DxMl12f0.js";import{T as y}from"./TestRouter-BPry15am.js";import{P as l}from"./PluginHeader-BadCq0gi.js";import{C as p}from"./Container-BWMP3nyG.js";import{T as t}from"./Text-D_4MEUff.js";import{B as j}from"./BUIProvider-CODZF7Gz.js";import"./preload-helper-PPVm8Dsz.js";import"./index-nzz-P8v-.js";import"./index-B_F3XhPU.js";import"./utils-3NL5k6MD.js";import"./useObjectRef-DkL9ubw7.js";import"./useCollection-wUfEKc5z.js";import"./useFocusRing-BUeBOB9T.js";import"./Hidden-CNVj1O9n.js";import"./keyboard-CnDC_pr8.js";import"./getMetaValue-0DfvLMPS.js";import"./FocusScope-Dds1KH0H.js";import"./useEvent-B7TG6soD.js";import"./I18nProvider-UDqz1BBj.js";import"./usePress-DgtfUK3u.js";import"./textSelection-BT0jY6mz.js";import"./useControlledState-CB_Dp0WN.js";import"./Link-CSsvie0U.js";import"./useLink-amxKkkhK.js";import"./useHover-9R4RWvxN.js";import"./useLocalizedStringFormatter-BptuCW3L.js";import"./Button-sP6EbfUV.js";import"./Label-DO3oNf8-.js";import"./useLabel-BboIV_hU.js";import"./useLabels-zLztKJui.js";import"./number-LN-ZkhTW.js";import"./useButton-qEEs7uYK.js";import"./Menu-CtgtScx3.js";import"./Autocomplete-DfvYa7ls.js";import"./useLoadMoreSentinel-CXQLMeRD.js";import"./Input-Dhy4GcVV.js";import"./ListBox-C7NW3VwU.js";import"./SelectionIndicator-nrV6M_Wd.js";import"./Text-Die52xPO.js";import"./useListState-DvAGH91H.js";import"./Dialog-DQBcMw1-.js";import"./Heading-nNja1oqE.js";import"./useOverlayTriggerState-DjuoS1Pd.js";import"./VisuallyHidden-CkIztYT8.js";import"./animation-C2Y7bT54.js";import"./SearchField-DeCQnpGL.js";import"./FieldError-DOD1FWzb.js";import"./Form-pdnkPNCy.js";import"./useFormValidation-BWh7_wQn.js";import"./useTextField-CbfIhMM7.js";import"./useField-Dsdiaa5J.js";import"./useFormReset-DfraqcsO.js";import"./Virtualizer-CXzPUS3S.js";import"./useFilter-D15kPKvR.js";import"./getNodeText-DZv6kL1R.js";import"./BUIRoutingProvider-ClKwZ-8A.js";import"./Link-Ckpuh0OP.js";import"./Tooltip-DlwoqS5z.js";import"./useTooltipTriggerState-BgJ1Vo_J.js";import"./VisuallyHidden-DXzQ0lpB.js";import"./Tabs-DcwelzhP.js";import"./useHasTabbableChild-C6vD61y3.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

The FullPage component consumes the \`--bui-header-height\` CSS custom property
set by the Header component to calculate its height as
\`calc(100dvh - var(--bui-header-height, 0px))\`. Content inside the FullPage
scrolls independently while the Header stays visible.

@public`,methods:[],displayName:"FullPage",props:{className:{required:!1,tsType:{name:"string"},description:""}},composes:["Omit"]};const m=P.meta({title:"Backstage UI/FullPage",component:r,parameters:{layout:"fullscreen"}}),c=i=>e.jsx(y,{children:e.jsx(j,{children:e.jsx(i,{})})}),F=[{id:"overview",label:"Overview",href:"/overview"},{id:"checks",label:"Checks",href:"/checks"},{id:"tracks",label:"Tracks",href:"/tracks"},{id:"campaigns",label:"Campaigns",href:"/campaigns"}],u=Array.from({length:20},(i,n)=>e.jsx(t,{as:"p",children:"Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam, quos. Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."},n)),o=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{style:{backgroundColor:"#c3f0ff"},children:e.jsx(p,{children:e.jsx(t,{as:"p",children:"This content fills the remaining viewport height below the Header."})})})]})}),a=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"h2",variant:"title-medium",children:"Scrollable Content"}),e.jsx(t,{as:"p",children:"The content below scrolls independently while the Header stays pinned at the top."}),u]})})]})}),s=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin",tabs:F}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"p",children:"The FullPage height adjusts automatically when the Header includes tabs, thanks to the ResizeObserver measuring the Header's actual height."}),u]})})]})});o.input.parameters={...o.input.parameters,docs:{...o.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage style={{
      backgroundColor: '#c3f0ff'
    }}>
        <Container>
          <Text as="p">
            This content fills the remaining viewport height below the Header.
          </Text>
        </Container>
      </FullPage>
    </>
})`,...o.input.parameters?.docs?.source}}};a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage>
        <Container>
          <Text as="h2" variant="title-medium">
            Scrollable Content
          </Text>
          <Text as="p">
            The content below scrolls independently while the Header stays
            pinned at the top.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...a.input.parameters?.docs?.source}}};s.input.parameters={...s.input.parameters,docs:{...s.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" tabs={tabs} />
      <FullPage>
        <Container>
          <Text as="p">
            The FullPage height adjusts automatically when the Header includes
            tabs, thanks to the ResizeObserver measuring the Header's actual
            height.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...s.input.parameters?.docs?.source}}};const De=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,De as __namedExportsOrder};
