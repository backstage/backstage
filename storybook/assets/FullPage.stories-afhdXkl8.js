import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-b-099oUY.js";import{T as y}from"./TestRouter-CTIlk6Ar.js";import{P as l}from"./PluginHeader-FfnDiSvk.js";import{C as p}from"./Container-3nWuzzLm.js";import{T as t}from"./Text--7o_2VHz.js";import{B as j}from"./BUIProvider-Z9tRFW02.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BXF8Aip-.js";import"./index-DCxf5UiJ.js";import"./utils-BcZOjE46.js";import"./useObjectRef-_cdZxeHN.js";import"./useCollection-Cm4REWEO.js";import"./CollectionBuilder-CZJJtjVk.js";import"./filterDOMProps-BvJXCKk3.js";import"./openLink-CkS9OkJI.js";import"./Hidden-MtBgmG93.js";import"./keyboard-BL1sCqHe.js";import"./getMetaValue-5TgIQIFF.js";import"./FocusScope-CIDgMK7t.js";import"./useEvent-TAPLmRPe.js";import"./useFocusRing-DbrzlkJ5.js";import"./I18nProvider-WUSs6ely.js";import"./usePress-DwJdzKr6.js";import"./textSelection-f2as41uh.js";import"./useControlledState-DvSs12Vx.js";import"./Link-BYqm9YDr.js";import"./useLink-1B7kF5TU.js";import"./useHover-BrchwSoU.js";import"./useLocalizedStringFormatter-DoyLLNX9.js";import"./Button-Bv1Wc5wI.js";import"./Label-BpceP1C4.js";import"./useLabel-CzpsDhnF.js";import"./useLabels-8WjaigwA.js";import"./number-D6TiGdqC.js";import"./useButton-DCNMhMhO.js";import"./Menu-hXLPk2qv.js";import"./Autocomplete-DOLrtMhi.js";import"./useLoadMoreSentinel-CgfZqeRh.js";import"./Input-BsHXdWp1.js";import"./ListBox-BHVKtUFG.js";import"./SelectionIndicator-CxFltHeV.js";import"./Separator-B1TOG1Ro.js";import"./Text-QDC9sxQ6.js";import"./useListState-CVIrZUFx.js";import"./Dialog-DMuJedlB.js";import"./Heading-DTgrn3rm.js";import"./useOverlayTriggerState-Xy90ppLo.js";import"./VisuallyHidden-B9M4FVL-.js";import"./animation-CUwLXcdR.js";import"./SearchField-BLssJQIg.js";import"./FieldError-DVNJipvU.js";import"./Form-CzYXbleE.js";import"./useFormValidation--mOXP5q2.js";import"./useTextField-CzfEc_JX.js";import"./useField-2f06Xi0H.js";import"./useFormReset-B2Q247AH.js";import"./Virtualizer-Cq1EbD9L.js";import"./useFilter-CfAeeWgJ.js";import"./getNodeText-NPWBduTq.js";import"./BUIRoutingProvider-6F-VsHTe.js";import"./Link-WNQv6DkR.js";import"./Tooltip-BNCfdWoF.js";import"./useTooltipTriggerState-Bhp3BxX8.js";import"./VisuallyHidden-NKthL2af.js";import"./Tabs-CDU-oAj6.js";import"./useHasTabbableChild-BpMg2yh_.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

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
})`,...s.input.parameters?.docs?.source}}};const Ee=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,Ee as __namedExportsOrder};
